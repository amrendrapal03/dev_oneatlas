import type {
  GeneratedFile,
  GenerationResult,
} from '../../shared/types/generation.types';
import { prismaBuilder } from '../../generators/schema/prisma.builder';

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
}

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
  const paths = new Set(files.map((file) => file.filePath));
  const issues: CompileValidationIssue[] = [];

  for (const file of files) {
    if (
      file.content.includes("@/lib/prisma") &&
      !paths.has('lib/prisma.ts')
    ) {
      issues.push({
        stage: 'imports',
        filePath: file.filePath,
        message: 'Missing generated Prisma client module lib/prisma.ts.',
        repaired: false,
      });
    }
  }

  return issues;
};

export const validateAndRepairGeneratedOutput = (
  result: GenerationResult,
): CompileValidationResult => {
  const deduped = dedupeFiles(result.files);
  const repairedFiles: GeneratedFile[] = [];
  const issues: CompileValidationIssue[] = [...deduped.issues];

  for (const file of deduped.files) {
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

  return {
    files: repairedFiles.map((file) =>
      file.filePath === 'prisma/schema.prisma'
        ? { ...file, content: prismaSchema }
        : file,
    ),
    prismaSchema,
    issues,
    valid: issues.every((issue) => issue.repaired),
  };
};

export const generatedOutputValidator = {
  validateAndRepair: validateAndRepairGeneratedOutput,
};

export default generatedOutputValidator;
