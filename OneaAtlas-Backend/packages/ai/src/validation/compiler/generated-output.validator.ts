import type {
  GeneratedFile,
  GenerationResult,
} from '../../shared/types/generation.types';
import { prismaBuilder } from '../../generators/schema/prisma.builder';
import {
  getGoldenTemplateFiles,
  isLockedGeneratedPath,
  sanitizeGeneratedFile,
  safeFallbackForFile,
} from '../../runtime/golden-template';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';

export interface CompileValidationIssue {
  stage: 'typescript' | 'prisma' | 'eslint' | 'imports' | 'jsx';
  filePath?: string;
  message: string;
  repaired: boolean;
}

export interface CompileValidationResult {
  files: GeneratedFile[];
  prismaSchema: string;
  issues: CompileValidationIssue[];
  valid: boolean;
  materializedRoot?: string;
}

const findWorkspaceBin = (binary: string): string | null => {
  const candidates = [
    process.env[`ONEATLAS_${binary.toUpperCase()}_BIN`],
    resolve(process.cwd(), '..', '..', 'node_modules', '.bin', `${binary}.CMD`),
    resolve(process.cwd(), '..', '..', 'node_modules', '.bin', binary),
    resolve(process.cwd(), '..', 'db', 'node_modules', '.bin', `${binary}.CMD`),
    resolve(process.cwd(), '..', 'db', 'node_modules', '.bin', binary),
    resolve(process.cwd(), 'packages', 'db', 'node_modules', '.bin', `${binary}.CMD`),
    resolve(process.cwd(), 'packages', 'db', 'node_modules', '.bin', binary),
    resolve(process.cwd(), 'node_modules', '.bin', `${binary}.CMD`),
    resolve(process.cwd(), 'node_modules', '.bin', binary),
  ].filter(Boolean) as string[];

  return candidates.find((candidate) => existsSync(candidate)) ?? null;
};

const dedupeFiles = (
  files: GeneratedFile[],
): { files: GeneratedFile[]; issues: CompileValidationIssue[] } => {
  const byPath = new Map<string, GeneratedFile>();
  const issues: CompileValidationIssue[] = [];

  for (const file of files) {
    if (byPath.has(file.filePath)) {
      issues.push({
        stage: 'imports',
        filePath: file.filePath,
        message: `Duplicate generated file ${file.filePath} was removed.`,
        repaired: true,
      });
      continue;
    }

    byPath.set(file.filePath, file);
  }

  return { files: Array.from(byPath.values()), issues };
};

const repairFileContent = (
  file: GeneratedFile,
): { file: GeneratedFile; issues: CompileValidationIssue[] } => {
  const issues: CompileValidationIssue[] = [];
  let content = file.content;

  if (content.includes('z.object({})')) {
    content = content.replace(/z\.object\(\{\}\)/g, 'z.record(z.string(), z.unknown())');
    issues.push({
      stage: 'typescript',
      filePath: file.filePath,
      message: 'Repaired empty Zod object schema.',
      repaired: true,
    });
  }

  if (content.includes("tenant_mock")) {
    content = content.replace(/tenant_mock/g, 'default');
    issues.push({
      stage: 'imports',
      filePath: file.filePath,
      message: 'Repaired mock tenant placeholder.',
      repaired: true,
    });
  }

  if (content.includes("window.location.pathname.replace('/(dashboard)', '/api')")) {
    content = content.replace(
      /window\.location\.pathname\.replace\('\/\(dashboard\)', '\/api'\)/g,
      "window.location.pathname.replace(/^\\/[^/]+/, '/api')",
    );
    issues.push({
      stage: 'imports',
      filePath: file.filePath,
      message: 'Repaired dashboard route to API route resolver.',
      repaired: true,
    });
  }

  return {
    file: {
      ...file,
      content,
    },
    issues,
  };
};

const validateImports = (
  files: GeneratedFile[],
): CompileValidationIssue[] => {
  return [];
};

const materializeFiles = (
  files: GeneratedFile[],
  prismaSchema: string,
): string => {
  const artifactRoot = resolve(process.cwd(), '.oneatlas-generated');
  mkdirSync(artifactRoot, { recursive: true });
  const root = mkdtempSync(join(artifactRoot, 'run-'));
  const baseFiles: GeneratedFile[] = getGoldenTemplateFiles().map((f) => ({
    filePath: f.filePath,
    fileType: 'support' as const,
    content: f.content,
  }));

  const allFiles = [
    ...baseFiles,
    ...files.filter((file) => file.filePath !== 'prisma/schema.prisma'),
    {
      filePath: 'prisma/schema.prisma',
      fileType: 'prisma-schema' as const,
      content: prismaSchema,
    },
  ];

  for (const file of allFiles) {
    const target = join(root, file.filePath);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, file.content);
  }

  return root;
};

const runMaterializedValidation = (
  files: GeneratedFile[],
  prismaSchema: string,
): { issues: CompileValidationIssue[]; root?: string } => {
  if (process.env.ONEATLAS_VALIDATE_GENERATED_PROJECT === 'false') {
    return { issues: [] };
  }

  const issues: CompileValidationIssue[] = [];
  let root: string | undefined;

  try {
    root = materializeFiles(files, prismaSchema);

    const prismaBin = findWorkspaceBin('prisma');
    if (prismaBin) {
      try {
        execFileSync(prismaBin, ['validate', '--schema=prisma/schema.prisma'], {
          cwd: root,
          stdio: 'pipe',
          shell: process.platform === 'win32',
          env: {
            ...process.env,
            DATABASE_URL:
              process.env.DATABASE_URL ??
              'postgresql://oneatlas:oneatlas@localhost:5432/oneatlas',
          },
        });
      } catch (error) {
        issues.push({
          stage: 'prisma',
          filePath: 'prisma/schema.prisma',
          message: error instanceof Error ? error.message : 'Materialized Prisma validation failed.',
          repaired: false,
        });
      }
    } else {
      issues.push({
        stage: 'prisma',
        filePath: 'prisma/schema.prisma',
        message: 'Prisma CLI was not found; materialized Prisma validation skipped.',
        repaired: false,
      });
    }

    const tscBin = findWorkspaceBin('tsc');
    if (tscBin) {
      try {
        execFileSync(tscBin, ['--noEmit', '--pretty', 'false'], {
          cwd: root,
          stdio: 'pipe',
          shell: process.platform === 'win32',
          env: {
            ...process.env,
            DATABASE_URL:
              process.env.DATABASE_URL ??
              'postgresql://oneatlas:oneatlas@localhost:5432/oneatlas',
          },
        });
      } catch (error) {
        issues.push({
          stage: 'typescript',
          message: error instanceof Error ? error.message : 'Materialized TypeScript validation failed.',
          repaired: false,
        });
      }
    } else {
      issues.push({
        stage: 'typescript',
        message: 'TypeScript CLI was not found; materialized TypeScript validation skipped.',
        repaired: false,
      });
    }
  } catch (error) {
    issues.push({
      stage: 'typescript',
      message: error instanceof Error ? error.message : 'Unable to materialize generated project.',
      repaired: false,
    });
  } finally {
    if (root && process.env.ONEATLAS_KEEP_GENERATED_VALIDATION_ARTIFACTS !== 'true') {
      rmSync(root, { recursive: true, force: true });
    }
  }

  return { issues, root };
};

export const validateAndRepairGeneratedOutput = (
  result: GenerationResult,
): CompileValidationResult => {
  const deduped = dedupeFiles(result.files);
  const restrictedFiles: GeneratedFile[] = [];
  const issues: CompileValidationIssue[] = [...deduped.issues];

  for (const file of deduped.files) {
    if (isLockedGeneratedPath(file.filePath)) {
      issues.push({
        stage: 'imports',
        filePath: file.filePath,
        message: `Locked path ${file.filePath} was ignored.`,
        repaired: true,
      });
      continue;
    }

    const sanitized = sanitizeGeneratedFile(file);
    if (sanitized.blocked) {
      issues.push({
        stage: 'imports',
        filePath: sanitized.file.filePath,
        message: `Forbidden patterns detected (${sanitized.reasons.join(', ')}); file replaced for preview stability.`,
        repaired: true,
      });
      restrictedFiles.push(safeFallbackForFile(sanitized.file));
      continue;
    }

    restrictedFiles.push(sanitized.file);
  }

  const repairedFiles: GeneratedFile[] = [];
  for (const file of restrictedFiles) {
    const repaired = repairFileContent(file);
    repairedFiles.push(repaired.file);
    issues.push(...repaired.issues);
  }

  const prismaSchema = prismaBuilder.repair(result.prismaSchema);
  const prismaValidation = prismaBuilder.validate(prismaSchema);

  if (!prismaValidation.valid) {
    issues.push({
      stage: 'prisma',
      filePath: 'prisma/schema.prisma',
      message: prismaValidation.error ?? 'Prisma schema validation failed.',
      repaired: false,
    });
  }

  issues.push(...validateImports(repairedFiles));
  const materializedValidation = runMaterializedValidation(
    repairedFiles,
    prismaSchema,
  );
  issues.push(...materializedValidation.issues);

  return {
    files: repairedFiles.map((file) =>
      file.filePath === 'prisma/schema.prisma'
        ? { ...file, content: prismaSchema }
        : file,
    ),
    prismaSchema,
    issues,
    valid: issues.every((issue) => issue.repaired),
    materializedRoot: materializedValidation.root,
  };
};

export const generatedOutputValidator = {
  validateAndRepair: validateAndRepairGeneratedOutput,
};

export default generatedOutputValidator;
