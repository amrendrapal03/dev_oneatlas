import * as dotenv from 'dotenv';
import * as path from 'path';
import { Redis } from '@upstash/redis';
import { prisma } from '@oneatlas/db';
import { ProcessRegistry } from './process.registry';
import { WorkspaceManager } from './workspace.manager';
import { ProcessExecutor } from './process.executor';
import { DbProvisioner } from './db.provisioner';
import { ProxyRouter } from './proxy.router';
import { CleanupSweeper } from './cleanup.sweeper';
import { RuntimeEvent } from './types';

// Load environment variables from OneaAtlas-Backend/.env
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL || '',
  token: process.env.UPSTASH_REDIS_REST_TOKEN || ''
});

async function main() {
  console.log('================================================================');
  console.log('                OneAtlas Execution Engine                       ');
  console.log('================================================================');

  // Initialize Core Services
  const registry = new ProcessRegistry();
  const workspaceManager = new WorkspaceManager();
  const executor = new ProcessExecutor(registry, workspaceManager);
  const dbProvisioner = new DbProvisioner();

  // Warm node_modules base template (this will execute pnpm install if needed)
  workspaceManager.ensureBaseTemplateWarmed();

  // Start HTTP reverse proxy router on port 3002
  const proxyRouter = new ProxyRouter(registry, workspaceManager, executor, 3002);
  proxyRouter.start();

  // Start Sweeper to cleanup idle / zombie processes
  const sweeper = new CleanupSweeper(registry, workspaceManager);
  sweeper.start();

  console.log('[Executor] Pulling build tasks from Redis queue:deploy...');
  
  // Start job polling loop
  while (true) {
    try {
      // Atomic dequeue using LMOVE
      const rawJob = await redis.lmove(
        'queue:deploy',
        'queue:deploy:processing',
        'right',
        'left'
      );

      if (!rawJob) {
        // Queue is empty, pause briefly to save requests
        await new Promise((resolve) => setTimeout(resolve, 2000));
        continue;
      }

      console.log('[Executor] Picked up deployment task:', JSON.stringify(rawJob));
      const job = (typeof rawJob === 'string' ? JSON.parse(rawJob) : rawJob) as any;
      const { deploymentId } = job.payload;

      await processDeployment(deploymentId, executor, dbProvisioner, workspaceManager, registry, rawJob);
    } catch (loopError) {
      console.error('[Executor] Error in worker polling loop:', loopError);
      await new Promise((resolve) => setTimeout(resolve, 5000));
    }
  }
}

async function processDeployment(
  deploymentId: string,
  executor: ProcessExecutor,
  dbProvisioner: DbProvisioner,
  workspaceManager: WorkspaceManager,
  registry: ProcessRegistry,
  rawJob: any
) {
  let logBuffer = '';
  const appendLog = (source: 'stdout' | 'stderr' | 'system', line: string) => {
    const formatted = `[${new Date().toISOString()}] [${source.toUpperCase()}] ${line}\n`;
    logBuffer += formatted;
    console.log(`[${deploymentId}] ${formatted.trim()}`);
  };

  const publishEvent = async (event: RuntimeEvent, details?: any) => {
    const payload = JSON.stringify({ event, details, timestamp: new Date().toISOString() });
    await redis.publish(`events:deployment:${deploymentId}`, payload);
    // Update deployment log in database dynamically
    await prisma.deployment.update({
      where: { id: deploymentId },
      data: { buildLog: logBuffer }
    });
  };

  try {
    // 1. Fetch deployment details
    const deployment = await prisma.deployment.findUnique({
      where: { id: deploymentId },
      include: { project: true }
    });

    if (!deployment) {
      appendLog('stderr', `Deployment record ${deploymentId} not found in database.`);
      await redis.lrem('queue:deploy:processing', 1, rawJob);
      return;
    }

    appendLog('system', `Starting compilation & deployment build for project: ${deployment.project.name}`);

    // Update status to BUILDING
    await prisma.deployment.update({
      where: { id: deploymentId },
      data: { status: 'BUILDING', buildLog: logBuffer }
    });

    // 2. Resolve code files
    const code = (deployment.codeSnapshot || deployment.project.generatedCode) as any;
    if (!code || !code.files) {
      throw new Error('No generated code source found on project or deployment snapshot.');
    }

    const files = code.files;
    const appId = deployment.projectId;
    const dbSchema = `tenant_${appId.toLowerCase()}`;

    // 3. Provision workspace directory & metadata
    appendLog('system', 'Provisioning application sandbox workspace...');
    const { workspacePath } = workspaceManager.provisionWorkspace(
      appId,
      deployment.id,
      files,
      dbSchema
    );

    // 4. Provision database schema
    await publishEvent('PRISMA_GENERATE_STARTED');
    const tenantDbUrl = await dbProvisioner.provision(appId, workspacePath, dbSchema, appendLog);

    // 5. Run next compile build
    const executorOptions = {
      appId,
      generationId: deployment.id,
      port: 0, // Assigned dynamically at start time
      workspacePath,
      dbSchema,
      env: {
        DATABASE_URL: tenantDbUrl,
        NEXT_PUBLIC_APP_ID: appId
      },
      onEvent: (event: RuntimeEvent, details: any) => publishEvent(event, details),
      onLog: (source: 'stdout' | 'stderr' | 'system', line: string) => appendLog(source, line)
    };

    const buildSuccess = await executor.build(executorOptions);
    if (!buildSuccess) {
      throw new Error('Next.js build compilation failed. Check stdout/stderr logs.');
    }

    // Update status to DEPLOYING
    await prisma.deployment.update({
      where: { id: deploymentId },
      data: { status: 'DEPLOYING', buildLog: logBuffer }
    });

    // 6. Allocate runtime port and launch process
    const port = await registry.allocatePort();
    executorOptions.port = port;

    appendLog('system', `Launching Next.js server runner on port ${port}...`);
    await executor.start(executorOptions);

    // 7. Update status to LIVE
    const previewUrl = `http://${appId}.preview.localhost:3002`;
    await prisma.deployment.update({
      where: { id: deploymentId },
      data: {
        status: 'LIVE',
        deployedUrl: previewUrl,
        buildLog: logBuffer,
        deployedAt: new Date()
      }
    });

    appendLog('system', `Deployment successful. Live preview: ${previewUrl}`);
    await publishEvent('PREVIEW_READY', { url: previewUrl });

  } catch (error: any) {
    const errorMsg = error instanceof Error ? error.message : String(error);
    appendLog('stderr', `Compilation build process failed: ${errorMsg}`);
    
    // Update status to FAILED
    await prisma.deployment.update({
      where: { id: deploymentId },
      data: {
        status: 'FAILED',
        errorMessage: errorMsg,
        buildLog: logBuffer
      }
    });

    await publishEvent('BUILD_FAILED', { error: errorMsg });

  } finally {
    // Remove job from processing list (acknowledge task completion)
    await redis.lrem('queue:deploy:processing', 1, rawJob);
  }
}

// Start runner
main().catch((err) => {
  console.error('Fatal startup error in Execution Engine:', err);
  process.exit(1);
});
