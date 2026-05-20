import * as fs from 'node:fs/promises';
import * as fsSync from 'node:fs';
import * as path from 'node:path';
import { spawn } from 'node:child_process';
import * as http from 'node:http';
import * as net from 'node:net';

interface GeneratedFile {
  filePath: string;
  content: string;
}

interface MaterializeResult {
  workspacePath: string;
  buildStatus: 'success' | 'failed';
  previewStartupStatus: 'success' | 'failed';
}

const runningProcesses = new Map<string, any>();

const guaranteedComponents: Record<string, string> = {
  'components/ui/card.tsx': `import * as React from 'react';
import { cn } from '@/lib/utils';

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('rounded-lg border bg-white text-slate-950 shadow-sm', className)} {...props} />;
}

export function CardHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('flex flex-col space-y-1.5 p-6', className)} {...props} />;
}

export function CardTitle({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return <h3 className={cn('text-2xl font-semibold leading-none tracking-tight', className)} {...props} />;
}

export function CardDescription({ className, ...props }: React.HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn('text-sm text-slate-500', className)} {...props} />;
}

export function CardContent({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('p-6 pt-0', className)} {...props} />;
}

export function CardFooter({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('flex items-center p-6 pt-0', className)} {...props} />;
}
`,
  'components/ui/popover.tsx': `import * as React from 'react';
import { cn } from '@/lib/utils';

export function Popover({ children }: { children: React.ReactNode }) {
  return <div className="relative inline-block">{children}</div>;
}

export function PopoverTrigger({ children, asChild, ...props }: any) {
  return <button className="inline-flex items-center" {...props}>{children}</button>;
}

export function PopoverContent({ children, className, align = 'center', sideOffset = 4, ...props }: any) {
  return (
    <div
      className={cn(
        'absolute z-50 min-w-[8rem] overflow-hidden rounded-md border bg-white p-4 text-slate-950 shadow-md outline-none mt-2',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
`,
  'components/ui/command.tsx': `import * as React from 'react';
import { cn } from '@/lib/utils';

export function Command({ children, className, ...props }: any) {
  return <div className={cn('flex h-full w-full flex-col overflow-hidden rounded-md bg-white text-slate-950', className)} {...props}>{children}</div>;
}

export function CommandInput({ className, placeholder, ...props }: any) {
  return (
    <div className="flex items-center border-b px-3">
      <input
        className={cn('flex h-11 w-full rounded-md bg-transparent py-3 text-sm outline-none placeholder:text-slate-500 disabled:cursor-not-allowed disabled:opacity-50', className)}
        placeholder={placeholder}
        {...props}
      />
    </div>
  );
}

export function CommandList({ children, className, ...props }: any) {
  return <div className={cn('max-h-[300px] overflow-y-auto overflow-x-hidden', className)} {...props}>{children}</div>;
}

export function CommandEmpty({ children, ...props }: any) {
  return <div className="py-6 text-center text-sm" {...props}>{children ?? 'No results found.'}</div>;
}

export function CommandGroup({ children, heading, className, ...props }: any) {
  return (
    <div className={cn('overflow-hidden p-1 text-slate-950', className)} {...props}>
      {heading && <div className="px-2 py-1.5 text-xs font-medium text-slate-500">{heading}</div>}
      {children}
    </div>
  );
}

export function CommandItem({ children, className, ...props }: any) {
  return (
    <div
      className={cn(
        'relative flex cursor-default select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none hover:bg-slate-100 data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function CommandDialog({ children, ...props }: any) {
  return <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center"><div className="w-full max-w-lg border bg-white p-6 shadow-lg duration-200 sm:rounded-lg" {...props}>{children}</div></div>;
}
`,
  'components/ui/button.tsx': `import * as React from 'react';
import { cn } from '@/lib/utils';

export function Button({
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={cn('inline-flex items-center justify-center rounded-md bg-black px-4 py-2 text-sm font-medium text-white hover:bg-black/90 disabled:opacity-50', className)}
      {...props}
    />
  );
}
`,
  'components/ui/input.tsx': `import * as React from 'react';
import { cn } from '@/lib/utils';

export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn('w-full rounded-md border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-black/20', className)} {...props} />;
}
`,
  'components/ui/textarea.tsx': `import * as React from 'react';
import { cn } from '@/lib/utils';

export function Textarea({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn('w-full rounded-md border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-black/20', className)} {...props} />;
}
`,
  'components/ui/switch.tsx': `export function Switch({
  checked,
  onCheckedChange,
}: {
  checked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
}) {
  return (
    <input
      type="checkbox"
      checked={checked}
      onChange={(event) => onCheckedChange?.(event.target.checked)}
      className="h-4 w-4"
    />
  );
}
`,
  'components/ui/select.tsx': `import * as React from 'react';

export function Select({
  children,
  onValueChange,
  defaultValue,
}: {
  children: React.ReactNode;
  onValueChange?: (value: string) => void;
  defaultValue?: string;
}) {
  return (
    <select defaultValue={defaultValue} onChange={(event) => onValueChange?.(event.target.value)} className="w-full rounded-md border px-3 py-2 text-sm">
      {children}
    </select>
  );
}

export function SelectContent({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

export function SelectItem({ value, children }: { value: string; children: React.ReactNode }) {
  return <option value={value}>{children}</option>;
}

export function SelectTrigger({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

export function SelectValue({ placeholder }: { placeholder?: string }) {
  return <option value="">{placeholder ?? 'Select an option'}</option>;
}
`,
  'components/ui/form.tsx': `import * as React from 'react';

export function Form({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

export function FormControl({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

export function FormField({
  render,
}: {
  control: unknown;
  name: string;
  render: (props: { field: any }) => React.ReactNode;
}) {
  return <>{render({ field: {} })}</>;
}

export function FormItem({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={className ?? 'space-y-2'}>{children}</div>;
}

export function FormLabel({ children }: { children: React.ReactNode }) {
  return <label className="text-sm font-medium">{children}</label>;
}

export function FormMessage() {
  return null;
}
`,
  'components/ui/data-table.tsx': `export interface DataTableColumn<TData> {
  accessorKey: keyof TData | string;
  header: string;
}

export function DataTable<TData extends Record<string, unknown>>({
  columns,
  data,
}: {
  columns: DataTableColumn<TData>[];
  data: TData[];
}) {
  return (
    <div className="overflow-hidden rounded-md border bg-white">
      <table className="w-full text-sm">
        <thead className="bg-muted/40 text-left">
          <tr>
            {columns.map((column) => (
              <th key={String(column.accessorKey)} className="px-4 py-3 font-medium">
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, index) => (
            <tr key={String(row.id ?? index)} className="border-t">
              {columns.map((column) => (
                <td key={String(column.accessorKey)} className="px-4 py-3">
                  {String(row[column.accessorKey] ?? '')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
`
};

async function findRepoRoot(startDir: string): Promise<string> {
  let currentDir = startDir;
  while (true) {
    try {
      const pnpmFile = path.join(currentDir, 'pnpm-workspace.yaml');
      const stat = await fs.stat(pnpmFile);
      if (stat.isFile()) {
        return currentDir;
      }
    } catch {}
    const parentDir = path.dirname(currentDir);
    if (parentDir === currentDir) {
      break;
    }
    currentDir = parentDir;
  }
  return startDir;
}

async function findNodeModules(repoRoot: string): Promise<string | null> {
  const paths = [
    path.join(repoRoot, 'OneaAtlas-Backend', 'node_modules'),
    path.join(repoRoot, 'node_modules'),
    path.join(repoRoot, 'OneaAtlas-Backend', 'apps', 'web', 'node_modules'),
    path.join(repoRoot, 'OneaAtlas-Backend', 'apps', 'executor', '.templates', 'base', 'node_modules'),
  ];
  for (const p of paths) {
    try {
      const reactPath = path.join(p, 'react');
      const stat = await fs.stat(reactPath);
      if (stat.isDirectory()) {
        return p;
      }
    } catch {}
  }
  for (const p of paths) {
    try {
      const stat = await fs.stat(p);
      if (stat.isDirectory()) {
        return p;
      }
    } catch {}
  }
  return null;
}

function isPortAvailable(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.once('error', () => {
      resolve(false);
    });
    server.once('listening', () => {
      server.close();
      resolve(true);
    });
    server.listen(port);
  });
}

async function getAvailablePort(startPort = 3005): Promise<number> {
  let port = startPort;
  while (!(await isPortAvailable(port))) {
    port++;
  }
  return port;
}

function pollServerListening(port: number, timeoutMs = 15000): Promise<boolean> {
  return new Promise((resolve) => {
    const startTime = Date.now();
    const check = () => {
      if (Date.now() - startTime > timeoutMs) {
        resolve(false);
        return;
      }
      const req = http.request({
        host: '127.0.0.1',
        port: port,
        path: '/',
        method: 'GET',
        timeout: 500
      }, (res) => {
        resolve(true);
        req.destroy();
      });

      req.on('error', () => {
        req.destroy();
        setTimeout(check, 500);
      });

      req.end();
    };
    check();
  });
}

function runCommandAsync(
  command: string,
  args: string[],
  cwd: string,
  onLog: (line: string) => void
): Promise<{ success: boolean; exitCode: number }> {
  return new Promise((resolve) => {
    const proc = spawn(command, args, {
      cwd,
      env: { ...process.env },
      shell: true,
    });

    proc.stdout?.on('data', (data) => {
      const lines = data.toString().split(/\r?\n/);
      for (const line of lines) {
        if (line.trim()) {
          onLog(line.trim());
        }
      }
    });

    proc.stderr?.on('data', (data) => {
      const lines = data.toString().split(/\r?\n/);
      for (const line of lines) {
        if (line.trim()) {
          onLog(line.trim());
        }
      }
    });

    proc.on('close', (code) => {
      resolve({ success: code === 0, exitCode: code ?? 0 });
    });

    proc.on('error', (err) => {
      onLog(`Error spawning command ${command}: ${err.message}`);
      resolve({ success: false, exitCode: -1 });
    });
  });
}

export async function materializeWorkspace(
  appId: string,
  files: GeneratedFile[],
  onLog: (message: string) => void
): Promise<MaterializeResult> {
  const repoRoot = await findRepoRoot(__dirname);
  const workspacesDir = path.join(repoRoot, '.workspaces');
  const workspacePath = path.join(workspacesDir, appId);

  // Terminate any previously running process for this appId
  if (runningProcesses.has(appId)) {
    const oldProc = runningProcesses.get(appId);
    try {
      oldProc.kill();
      onLog(`Terminated previous running app instance for ${appId}`);
    } catch (e) {
      console.error(`Failed to kill old process for ${appId}:`, e);
    }
    runningProcesses.delete(appId);
  }

  // 1. Create workspace folder: .workspaces/<appId>/
  if (fsSync.existsSync(workspacePath)) {
    try {
      const children = await fs.readdir(workspacePath);
      for (const child of children) {
        if (child !== 'node_modules') {
          await fs.rm(path.join(workspacePath, child), { recursive: true, force: true });
        }
      }
    } catch (e) {
      console.error('Error cleaning workspace:', e);
    }
  } else {
    await fs.mkdir(workspacePath, { recursive: true });
  }
  onLog('workspace created');

  // 2. Link node_modules (part of Copy Stable Base Template step)
  const workspaceNodeModules = path.join(workspacePath, 'node_modules');
  const targetNodeModules = await findNodeModules(repoRoot) || path.join(repoRoot, 'node_modules');
  if (!fsSync.existsSync(workspaceNodeModules)) {
    const symlinkType = process.platform === 'win32' ? 'junction' : 'dir';
    await fs.symlink(targetNodeModules, workspaceNodeModules, symlinkType);
    onLog('template copied');
  } else {
    onLog('template copied');
  }

  const relativeNodeModules = path.relative(workspacePath, targetNodeModules);
  const relativeNodeModulesPosix = relativeNodeModules.replace(/\\/g, '/');

  // 3. Write Stable Base Configuration Templates
  const defaultPackageJson = {
    name: `oneatlas-app-${appId}`,
    version: "0.1.0",
    private: true,
    scripts: {
      "dev": "next dev",
      "build": "next build",
      "start": "next start"
    },
    dependencies: {
      "next": "^15.0.0",
      "react": "^19.0.0",
      "react-dom": "^19.0.0",
      "zod": "^3.22.4",
      "clsx": "^2.1.1",
      "tailwind-merge": "^2.5.4",
      "lucide-react": "^0.451.0",
      "sonner": "^2.0.7",
      "framer-motion": "^11.0.0"
    },
    devDependencies: {
      "tailwindcss": "^3.4.1",
      "postcss": "^8.4.31",
      "autoprefixer": "^10.4.16",
      "typescript": "^5.3.3",
      "@types/node": "^20.11.0",
      "@types/react": "^18.2.0",
      "@types/react-dom": "^18.2.0"
    },
    pnpm: {
      overrides: {
        react: `link:${relativeNodeModulesPosix}/react`,
        "react-dom": `link:${relativeNodeModulesPosix}/react-dom`,
        next: `link:${relativeNodeModulesPosix}/next`
      }
    }
  };

  const defaultTsConfig = {
    compilerOptions: {
      target: "ES2020",
      lib: ["dom", "dom.iterable", "esnext"],
      allowJs: true,
      skipLibCheck: true,
      strict: true,
      noEmit: true,
      esModuleInterop: true,
      module: "esnext",
      moduleResolution: "bundler",
      resolveJsonModule: true,
      isolatedModules: true,
      jsx: "preserve",
      incremental: true,
      baseUrl: ".",
      paths: {
        "@/*": ["./*"]
      }
    },
    include: ["next-env.d.ts", "**/*.ts", "**/*.tsx"],
    exclude: ["node_modules"]
  };

  const defaultNextConfig = `
const path = require('path');
const targetNodeModules = ${JSON.stringify(targetNodeModules.replace(/\\/g, '/'))};

/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  webpack: (config) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      react: path.resolve(targetNodeModules, 'react'),
      'react-dom': path.resolve(targetNodeModules, 'react-dom'),
    };
    return config;
  },
};
module.exports = nextConfig;
`;

  const defaultTailwindConfig = `
import type { Config } from "tailwindcss";
const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx}",
    "./components/**/*.{js,ts,jsx,tsx}",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {},
  },
  plugins: [],
};
export default config;
`;

  const defaultPostCssConfig = `
module.exports = {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
};
`;

  const writeIfMissing = async (filename: string, content: string) => {
    const dest = path.join(workspacePath, filename);
    if (!fsSync.existsSync(dest)) {
      await fs.writeFile(dest, content, 'utf8');
    }
  };

  await writeIfMissing('package.json', JSON.stringify(defaultPackageJson, null, 2));
  await writeIfMissing('tsconfig.json', JSON.stringify(defaultTsConfig, null, 2));
  await writeIfMissing('next.config.js', defaultNextConfig);
  await writeIfMissing('tailwind.config.ts', defaultTailwindConfig);
  await writeIfMissing('postcss.config.js', defaultPostCssConfig);

  // 4. Overwrite and write generated files on top
  let filesWritten = 0;
  for (const file of files) {
    const targetFilePath = path.join(workspacePath, file.filePath);
    const targetDir = path.dirname(targetFilePath);

    let content = file.content;
    const hasHooks = /use(State|Effect|Context|Reducer|Ref|Memo|Callback|Transition|DeferredValue|FormStatus|FormState|ActionState)\b/.test(content);
    const isProviders = file.filePath.endsWith('providers.tsx') || file.filePath.endsWith('providers.ts') || file.filePath.endsWith('providers.jsx') || file.filePath.endsWith('providers.js');
    const isLayout = file.filePath.endsWith('layout.tsx') || file.filePath.endsWith('layout.jsx');

    if ((hasHooks || isProviders) && !isLayout) {
      if (!/^\s*['"]use client['"]/.test(content)) {
        content = `"use client";\n` + content;
      }
    }

    await fs.mkdir(targetDir, { recursive: true });
    await fs.writeFile(targetFilePath, content, 'utf8');
    filesWritten++;
    onLog('file written');
  }

  // 4b. Scan generated imports and inject missing guaranteed support components
  const injectedComponents: string[] = [];
  for (const [componentPath, componentContent] of Object.entries(guaranteedComponents)) {
    const compName = path.basename(componentPath, '.tsx');
    const importPattern = new RegExp(`@/components/ui/${compName}\\b`);
    
    // Scan if any generated file imports this component
    const isImported = files.some(f => importPattern.test(f.content));
    // Check if the file is already written in the files array
    const isAlreadyGenerated = files.some(
      f => f.filePath.replace(/\\/g, '/') === componentPath
    );

    if (isImported && !isAlreadyGenerated) {
      const targetFilePath = path.join(workspacePath, componentPath);
      const targetDir = path.dirname(targetFilePath);
      await fs.mkdir(targetDir, { recursive: true });
      await fs.writeFile(targetFilePath, componentContent, 'utf8');
      injectedComponents.push(componentPath);
      filesWritten++;
      onLog('file written');
    }
  }

  if (injectedComponents.length > 0) {
    onLog(`Auto-injected missing support components: ${injectedComponents.join(', ')}`);
  }

  onLog(`total files written: ${filesWritten}`);

  // 5. Build Flow
  onLog('build started');
  const buildResult = await runCommandAsync('pnpm', ['build'], workspacePath, onLog);
  onLog('build completed');

  let buildStatus: 'success' | 'failed' = 'failed';
  let previewStartupStatus: 'success' | 'failed' = 'failed';

  if (buildResult.success) {
    buildStatus = 'success';

    // 6. Preview Startup (next start)
    const port = await getAvailablePort(3005);
    onLog(`Starting preview server on port ${port}...`);

    const proc = spawn('npx', ['next', 'start', '-p', String(port)], {
      cwd: workspacePath,
      env: {
        ...process.env,
        PORT: String(port)
      },
      shell: true
    });

    proc.stdout?.on('data', (data) => {
      const lines = data.toString().split(/\r?\n/);
      for (const line of lines) {
        if (line.trim()) {
          onLog(`[Preview] ${line.trim()}`);
        }
      }
    });

    proc.stderr?.on('data', (data) => {
      const lines = data.toString().split(/\r?\n/);
      for (const line of lines) {
        if (line.trim()) {
          onLog(`[Preview] [Error] ${line.trim()}`);
        }
      }
    });

    const isListening = await pollServerListening(port);
    if (isListening) {
      onLog(`Preview server successfully started and listening on port ${port}`);
      previewStartupStatus = 'success';
      runningProcesses.set(appId, proc);
    } else {
      onLog(`Preview server failed to start or bind to port ${port} within timeout`);
      proc.kill();
    }
  }

  return {
    workspacePath,
    buildStatus,
    previewStartupStatus,
  };
}
