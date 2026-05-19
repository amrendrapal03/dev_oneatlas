import type {
  EntitySchema,
  FieldSchema,
  GeneratedFile,
} from '../../shared/types/generation.types';

const EXCLUDED_FIELDS = ['id', 'createdAt', 'updatedAt', 'tenantId'];

const lowerFirst = (value: string): string =>
  value.charAt(0).toLowerCase() + value.slice(1);

const getSearchableFields = (entity: EntitySchema): FieldSchema[] =>
  entity.fields
    .filter((field) => !EXCLUDED_FIELDS.includes(field.name))
    .filter((field) => field.prismaType === 'String' && !field.enumValues?.length)
    .slice(0, 4);

const buildSearchWhere = (entity: EntitySchema): string => {
  const searchable = getSearchableFields(entity);
  if (!searchable.length) return '';

  return `,
      ...(search
        ? {
            OR: [
${searchable
  .map((field) => `              { ${field.name}: { contains: search, mode: 'insensitive' as const } },`)
  .join('\n')}
            ],
          }
        : {})`;
};

const buildListRoute = (
  entity: EntitySchema,
): GeneratedFile => {
  const delegate = lowerFirst(entity.name);

  return {
    filePath: `app/api/${entity.nameSlug}/route.ts`,
    fileType: 'api-route',
    entityName: entity.name,
    content: `import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { ${entity.name}CreateSchema } from '@/lib/validations/${entity.nameSlug}';

const getTenantId = (request: NextRequest): string => {
  return request.headers.get('x-org-id') ?? request.headers.get('x-tenant-id') ?? 'default';
};

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const page = Math.max(Number(searchParams.get('page') ?? '1'), 1);
  const limit = Math.min(Math.max(Number(searchParams.get('limit') ?? '20'), 1), 100);
  const search = searchParams.get('search')?.trim();
  const tenantId = getTenantId(request);

  const where = {
    tenantId${buildSearchWhere(entity)}
  };

  const [data, total] = await Promise.all([
    prisma.${delegate}.findMany({
      where,
      orderBy: { updatedAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.${delegate}.count({ where }),
  ]);

  return NextResponse.json({
    data,
    meta: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  });
}

export async function POST(request: NextRequest) {
  try {
    const validated = ${entity.name}CreateSchema.parse(await request.json());
    const data = await prisma.${delegate}.create({
      data: {
        ...validated,
        tenantId: getTenantId(request),
      },
    });

    return NextResponse.json({ data }, { status: 201 });
  } catch (error: unknown) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Invalid request',
        code: 'VALIDATION_ERROR',
      },
      { status: 400 },
    );
  }
}
`,
  };
};

const buildDetailRoute = (
  entity: EntitySchema,
): GeneratedFile => {
  const delegate = lowerFirst(entity.name);

  return {
    filePath: `app/api/${entity.nameSlug}/[id]/route.ts`,
    fileType: 'api-route',
    entityName: entity.name,
    content: `import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { ${entity.name}UpdateSchema } from '@/lib/validations/${entity.nameSlug}';

const getTenantId = (request: NextRequest): string => {
  return request.headers.get('x-org-id') ?? request.headers.get('x-tenant-id') ?? 'default';
};

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  const data = await prisma.${delegate}.findFirst({
    where: {
      id,
      tenantId: getTenantId(request),
    },
  });

  if (!data) {
    return NextResponse.json({ error: '${entity.name} not found' }, { status: 404 });
  }

  return NextResponse.json({ data });
}

export async function PUT(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const tenantId = getTenantId(request);
    const validated = ${entity.name}UpdateSchema.parse(await request.json());

    const existing = await prisma.${delegate}.findFirst({ where: { id, tenantId } });
    if (!existing) {
      return NextResponse.json({ error: '${entity.name} not found' }, { status: 404 });
    }

    const data = await prisma.${delegate}.update({
      where: { id },
      data: validated,
    });

    return NextResponse.json({ data });
  } catch (error: unknown) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Invalid request',
        code: 'VALIDATION_ERROR',
      },
      { status: 400 },
    );
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  const tenantId = getTenantId(request);

  const existing = await prisma.${delegate}.findFirst({ where: { id, tenantId } });
  if (!existing) {
    return NextResponse.json({ error: '${entity.name} not found' }, { status: 404 });
  }

  await prisma.${delegate}.delete({ where: { id } });
  return NextResponse.json({ data: { id } });
}
`,
  };
};

const buildPrismaClient = (): GeneratedFile => ({
  filePath: 'lib/prisma.ts',
  fileType: 'config',
  content: `import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}
`,
});

export const generateCrudRoutes = (
  entity: EntitySchema,
): GeneratedFile[] => {
  return [
    buildListRoute(entity),
    buildDetailRoute(entity),
    buildPrismaClient(),
  ];
};

export const crudGenerator = {
  generate: generateCrudRoutes,
};

export default crudGenerator;
