import type {
  EntitySchema,
  FieldSchema,
  GeneratedFile,
} from '../../shared/types/generation.types';
import { uxCopy } from '../shared/ux-copy.helper';
import { enumRenderer } from '../shared/enum-renderer';

const SYSTEM_FIELDS = [
  'id',
  'createdAt',
  'updatedAt',
  'tenantId',
];

/**
 * Get display fields with semantic awareness
 */
const getDisplayFields = (
  fields: FieldSchema[],
): FieldSchema[] => {
  return fields
    .filter((field) => !SYSTEM_FIELDS.includes(field.name))
    .slice(0, 4);
};

/**
 * Generate table columns with semantic labels
 */
const generateColumns = (
  fields: FieldSchema[],
): string => {
  return fields
    .map((field) => {
      const header = field.label || uxCopy.toTitleCase(field.name);
      return `{
    accessorKey: '${field.name}',
    header: '${header}',
  }`;
    })
    .join(',\n');
};

/**
 * Generate form input with semantic intelligence
 */
const generateInput = (field: FieldSchema): string => {
  const label = field.label || uxCopy.toTitleCase(field.name);
  const placeholder = field.placeholder || `Enter ${label.toLowerCase()}...`;

  switch (field.uiComponent) {
    case 'Textarea':
      return `
<div className="grid gap-2">
  <label className="text-sm font-medium">${label}</label>
  <Textarea
    {...register('${field.name}')}
    placeholder="${placeholder}"
    className="min-h-[120px]"
  />
</div>`;

    case 'Switch':
      return `
<div className="flex items-center justify-between gap-4 rounded-xl border bg-background px-4 py-3 shadow-sm">
  <div className="min-w-0">
    <label className="block text-sm font-medium">${label}</label>
    <p className="mt-1 text-sm text-muted-foreground">Toggle as needed</p>
  </div>
  <input
    type="checkbox"
    {...register('${field.name}')}
    className="h-4 w-4"
  />
</div>`;

    case 'DatePicker':
      return `
<div className="grid gap-2">
  <label className="text-sm font-medium">${label}</label>
  <Input
    type="date"
    {...register('${field.name}')}
    placeholder="${placeholder}"
  />
</div>`;

    case 'NumberInput':
      return `
<div className="grid gap-2">
  <label className="text-sm font-medium">${label}</label>
  <Input
    type="number"
    {...register('${field.name}')}
    placeholder="${placeholder}"
    ${field.semanticType === 'currency' ? 'step="0.01"' : ''}
  />
</div>`;

    case 'Select':
      // Generate semantic enum options
      const options = field.enumValues
        ? enumRenderer.renderEnumOptions(field.enumValues, field.name)
          .map((opt) => `<option value="${opt.value}">${opt.label}</option>`)
          .join('\n')
        : '<option value="">Select an option</option>';

      return `
<div className="grid gap-2">
  <label className="text-sm font-medium">${label}</label>
  <select
    {...register('${field.name}')}
    className="h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm shadow-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/30"
  >
    <option value="">Select ${label.toLowerCase()}...</option>
    ${options}
  </select>
</div>`;

    default:
      // Intelligent input type based on semantic type
      let inputType = 'text';
      if (field.semanticType === 'email') inputType = 'email';
      if (field.semanticType === 'password') inputType = 'password';
      if (field.semanticType === 'url') inputType = 'url';
      if (field.semanticType === 'phone') inputType = 'tel';

      return `
<div className="grid gap-2">
  <label className="text-sm font-medium">${label}</label>
  <Input
    type="${inputType}"
    {...register('${field.name}')}
    placeholder="${placeholder}"
  />
</div>`;
  }
};

/**
 * Build list page with semantic rendering
 */
const buildListPage = (
  entity: EntitySchema,
): GeneratedFile => {
  const displayFields = getDisplayFields(entity.fields);
  const emptyStateMessage = uxCopy.generateEmptyStateMessage(
    entity.name,
    'no-data',
  );
  const createButtonText = uxCopy.generateButtonText('create', entity.name);

  return {
    filePath: `${entity.pagePath}/page.tsx`,
    fileType: 'page',
    entityName: entity.name,
    content: `'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';

import { DataTable } from '@/components/ui/data-table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';

const columns = [
${generateColumns(displayFields)}
];

const mockData = Array.from({ length: 8 }).map((_, idx) => ({
  id: String(idx + 1),
${displayFields
  .map((field) => {
    const key = field.name;
    if (field.semanticType === 'date' || field.semanticType === 'datetime') {
      return `  ${key}: new Date(Date.now() - idx * 86400000).toISOString(),`;
    }
    if (field.semanticType === 'currency' || (field.type && field.type.toLowerCase().includes('number')) || (field.type && field.type.toLowerCase().includes('int')) || (field.type && field.type.toLowerCase().includes('float'))) {
      return `  ${key}: (idx + 1) * 10,`;
    }
    if (field.semanticType === 'boolean' || (field.type && field.type.toLowerCase().includes('bool'))) {
      return `  ${key}: idx % 2 === 0,`;
    }
    if (field.enumValues?.length) {
      return `  ${key}: ${JSON.stringify(field.enumValues)}[idx % ${field.enumValues.length}],`;
    }
    return `  ${key}: \`${field.label} \${idx + 1}\`,`;
  })
  .join('\n')}
}));

export default function ${entity.namePlural}Page() {
  const [data, setData] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isError, setIsError] = useState(false);
  const [search, setSearch] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      setIsError(false);
      setIsLoading(true);
      try {
        const url = new URL('${entity.apiPath}', window.location.origin);
        if (search.trim()) url.searchParams.set('search', search.trim());
        const response = await fetch(url.toString());
        const result = await response.json();
        if (active) setData(result.data ?? []);
      } catch {
        if (active) {
          setIsError(true);
          setData(mockData);
        }
      } finally {
        if (active) setIsLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [search]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">${entity.namePlural}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage your ${entity.namePlural?.toLowerCase() || 'items'}
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Input
            placeholder="Search ${entity.namePlural?.toLowerCase() || 'items'}…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="sm:w-64"
          />

          <Button asChild>
            <Link href="/${entity.nameSlug}/new" className="gap-2">
              <Plus className="h-4 w-4" />
              ${createButtonText}
            </Link>
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="rounded-xl border bg-card p-4 shadow-sm">
          <div className="space-y-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-4 flex-1" />
              </div>
            ))}
          </div>
        </div>
      ) : isError ? (
        <div className="space-y-3">
          <div className="rounded-xl border bg-background p-4 text-sm text-muted-foreground">
            Showing mock data to keep preview stable.
          </div>
          <DataTable columns={columns} data={data} />
        </div>
      ) : data.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-background p-10 text-center shadow-sm">
          <p className="text-base font-semibold">
            ${emptyStateMessage.replace('to get started.', '')}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            ${emptyStateMessage}
          </p>
          <Button asChild className="mt-6">
            <Link href="/${entity.nameSlug}/new">
              Create Your First ${entity.name}
            </Link>
          </Button>
        </div>
      ) : (
        <DataTable columns={columns} data={data} />
      )}
    </div>
  );
}
`,
  };
};

/**
 * Build detail/edit page with semantic rendering
 */
const buildDetailPage = (
  entity: EntitySchema,
): GeneratedFile => {
  const editableFields = entity.fields.filter(
    (field) => !SYSTEM_FIELDS.includes(field.name),
  );
  const updateButtonText = uxCopy.generateButtonText('update', entity.name);

  return {
    filePath: `${entity.pagePath}/[id]/page.tsx`,
    fileType: 'page',
    entityName: entity.name,
    content: `'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { ChevronLeft } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

export default function ${entity.name}DetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const { register, handleSubmit, reset } = useForm();
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const loadRecord = async () => {
      try {
        if (!id) return;
        const response = await fetch('${entity.apiPath}/' + id);
        const result = await response.json();
        reset(result.data);
      } catch (error) {
        toast.error('Failed to load record');
      } finally {
        setIsLoading(false);
      }
    };

    void loadRecord();
  }, [id, reset]);

  const onSubmit = async (values: unknown) => {
    setIsSaving(true);
    try {
      if (!id) return;
      const response = await fetch('${entity.apiPath}/' + id, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(values),
      });

      if (!response.ok) {
        toast.error('Failed to update record');
        return;
      }

      toast.success('${entity.name} updated successfully');
    } catch (error) {
      toast.error('An error occurred');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="rounded-md border p-8 text-center text-muted-foreground">
          Loading...
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <Button variant="ghost" asChild className="gap-2">
        <Link href="/${entity.nameSlug}">
          <ChevronLeft className="h-4 w-4" />
          Back to ${entity.namePlural}
        </Link>
      </Button>

      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Edit ${entity.name}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Update ${entity.name?.toLowerCase() || 'item'} details
        </p>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-6"
      >
        <Card className="shadow-sm">
          <div className="p-6 space-y-6">
            ${editableFields.map(generateInput).join('\n')}
          </div>
        </Card>

        <div className="flex items-center justify-end gap-3">
          <Button variant="outline" asChild>
            <Link href="/${entity.nameSlug}">Cancel</Link>
          </Button>
          <Button type="submit" disabled={isSaving}>
            {isSaving ? 'Saving...' : '${updateButtonText}'}
          </Button>
        </div>
      </form>
    </div>
  );
}
`,
  };
};

/**
 * Build create page with semantic rendering
 */
const buildCreatePage = (
  entity: EntitySchema,
): GeneratedFile => {
  const createFields = entity.fields.filter(
    (field) => !SYSTEM_FIELDS.includes(field.name),
  );
  const createButtonText = uxCopy.generateButtonText('create', entity.name);

  return {
    filePath: `${entity.pagePath}/new/page.tsx`,
    fileType: 'page',
    entityName: entity.name,
    content: `'use client';

import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { ChevronLeft } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

export default function Create${entity.name}Page() {
  const router = useRouter();
  const { register, handleSubmit } = useForm();
  const [isSaving, setIsSaving] = useState(false);

  const onSubmit = async (values: unknown) => {
    setIsSaving(true);
    try {
      const response = await fetch('${entity.apiPath}', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(values),
      });

      if (!response.ok) {
        toast.error('Could not create ${entity.name}');
        return;
      }

      toast.success('${entity.name} created successfully');
      router.push('/${entity.nameSlug}');
    } catch (error) {
      toast.error('An error occurred');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <Button variant="ghost" asChild className="gap-2">
        <Link href="/${entity.nameSlug}">
          <ChevronLeft className="h-4 w-4" />
          Back to ${entity.namePlural}
        </Link>
      </Button>

      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Create ${entity.name}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Add a new ${entity.name?.toLowerCase() || 'item'} to your system
        </p>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-6"
      >
        <Card className="shadow-sm">
          <div className="p-6 space-y-6">
            ${createFields.map(generateInput).join('\n')}
          </div>
        </Card>

        <div className="flex items-center justify-end gap-3">
          <Button variant="outline" asChild>
            <Link href="/${entity.nameSlug}">Cancel</Link>
          </Button>
          <Button type="submit" disabled={isSaving}>
            {isSaving ? 'Creating...' : '${createButtonText}'}
          </Button>
        </div>
      </form>
    </div>
  );
}
`,
  };
};

export const generatePages = (
  entity: EntitySchema,
): GeneratedFile[] => {
  return [
    buildListPage(entity),
    buildDetailPage(entity),
    buildCreatePage(entity),
  ];
};

export const pageGenerator = {
  generate: generatePages,
};

export default pageGenerator;
