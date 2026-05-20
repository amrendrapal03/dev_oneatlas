import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getTenantId } from '@/lib/tenant';
import { TodoitemUpdateSchema } from '@/lib/validations/todoitems';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  const data = await prisma.todoitem.findFirst({
    where: {
      id,
      tenantId: await getTenantId(request),
    },
  });

  if (!data) {
    return NextResponse.json({ error: 'Todoitem not found' }, { status: 404 });
  }

  return NextResponse.json({ data });
}

export async function PUT(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const tenantId = await getTenantId(request);
    const validated = TodoitemUpdateSchema.parse(await request.json());

    const existing = await prisma.todoitem.findFirst({ where: { id, tenantId } });
    if (!existing) {
      return NextResponse.json({ error: 'Todoitem not found' }, { status: 404 });
    }

    const data = await prisma.todoitem.update({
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
  const tenantId = await getTenantId(request);

  const existing = await prisma.todoitem.findFirst({ where: { id, tenantId } });
  if (!existing) {
    return NextResponse.json({ error: 'Todoitem not found' }, { status: 404 });
  }

  await prisma.todoitem.delete({ where: { id } });
  return NextResponse.json({ data: { id } });
}
