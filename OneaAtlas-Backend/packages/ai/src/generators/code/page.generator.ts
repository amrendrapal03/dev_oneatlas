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
<div className="flex flex-col gap-2">
  <label className="font-medium">${label}</label>
  <textarea 
    {...register('${field.name}')} 
    placeholder="${placeholder}"
    className="border rounded-md p-2 min-h-[120px]" 
  />
</div>`;

    case 'Switch':
      return `
<div className="flex items-center gap-2">
  <input 
    type="checkbox" 
    {...register('${field.name}')}
    className="rounded border-gray-300"
  />
  <label className="font-medium">${label}</label>
</div>`;

    case 'DatePicker':
      return `
<div className="flex flex-col gap-2">
  <label className="font-medium">${label}</label>
  <input 
    type="date" 
    {...register('${field.name}')} 
    placeholder="${placeholder}"
    className="border rounded-md p-2" 
  />
</div>`;

    case 'NumberInput':
      return `
<div className="flex flex-col gap-2">
  <label className="font-medium">${label}</label>
  <input 
    type="number" 
    {...register('${field.name}')} 
    placeholder="${placeholder}"
    ${field.semanticType === 'currency' ? 'step="0.01"' : ''}
    className="border rounded-md p-2" 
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
<div className="flex flex-col gap-2">
  <label className="font-medium">${label}</label>
  <select 
    {...register('${field.name}')} 
    placeholder="${placeholder}"
    className="border rounded-md p-2"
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
<div className="flex flex-col gap-2">
  <label className="font-medium">${label}</label>
  <input 
    type="${inputType}" 
    {...register('${field.name}')} 
    placeholder="${placeholder}"
    className="border rounded-md p-2" 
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
import { useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';

import { DataTable } from '@/components/ui/data-table';
import { Button } from '@/components/ui/button';

const columns = [
${generateColumns(displayFields)}
];

export default function ${entity.namePlural}Page() {
  const { data = [], isLoading, isError } = useQuery({
    queryKey: ['${entity.nameSlug}'],
    queryFn: async () => {
      const response = await fetch('${entity.apiPath}');
      const result = await response.json();
      return result.data ?? [];
    },
  });

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">${entity.namePlural}</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage your ${entity.namePlural.toLowerCase()}
          </p>
        </div>

        <Button asChild>
          <Link href="./${entity.nameSlug}/new" className="gap-2">
            <Plus className="h-4 w-4" />
            ${createButtonText}
          </Link>
        </Button>
      </div>

      {isLoading ? (
        <div className="rounded-md border p-8 text-sm text-muted-foreground">
          Loading ${entity.namePlural.toLowerCase()}...
        </div>
      ) : isError ? (
        <div className="rounded-md border border-red-200 bg-red-50 p-8 text-sm text-red-700">
          Unable to load ${entity.namePlural.toLowerCase()}. Please try again.
        </div>
      ) : data.length === 0 ? (
        <div className="rounded-md border border-dashed p-8 text-center">
          <p className="font-medium">${emptyStateMessage.replace('to get started.', '')}</p>
          <p className="text-sm text-muted-foreground mt-1">
            ${emptyStateMessage}
          </p>
          <Button asChild className="mt-4">
            <Link href="./${entity.nameSlug}/new">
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
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { ChevronLeft } from 'lucide-react';

import { Button } from '@/components/ui/button';

export default function ${entity.name}DetailPage() {
  const { register, handleSubmit, reset } = useForm();
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const loadRecord = async () => {
      try {
        const response = await fetch(window.location.pathname.replace('/(dashboard)', '/api'));
        const result = await response.json();
        reset(result.data);
      } catch (error) {
        toast.error('Failed to load record');
      } finally {
        setIsLoading(false);
      }
    };

    void loadRecord();
  }, [reset]);

  const onSubmit = async (values: unknown) => {
    setIsSaving(true);
    try {
      const response = await fetch(window.location.pathname.replace('/(dashboard)', '/api'), {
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
    <div className="p-6 max-w-2xl space-y-6">
      <Button variant="ghost" asChild className="gap-2">
        <Link href="/${entity.nameSlug}">
          <ChevronLeft className="h-4 w-4" />
          Back to ${entity.namePlural}
        </Link>
      </Button>

      <div>
        <h1 className="text-3xl font-bold">Edit ${entity.name}</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Update ${entity.name.toLowerCase()} details
        </p>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-6 bg-background rounded-lg border p-6"
      >
        ${editableFields.map(generateInput).join('\n')}

        <Button 
          type="submit"
          disabled={isSaving}
          className="w-full"
        >
          {isSaving ? 'Saving...' : '${updateButtonText}'}
        </Button>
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

import { Button } from '@/components/ui/button';

export default function Create${entity.name}Page() {
  const router = useRouter();
  const { register, handleSubmit } = useForm();
  const [isSaving, setIsSaving] = React.useState(false);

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
    <div className="p-6 max-w-2xl space-y-6">
      <Button variant="ghost" asChild className="gap-2">
        <Link href="/${entity.nameSlug}">
          <ChevronLeft className="h-4 w-4" />
          Back to ${entity.namePlural}
        </Link>
      </Button>

      <div>
        <h1 className="text-3xl font-bold">Create ${entity.name}</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Add a new ${entity.name.toLowerCase()} to your system
        </p>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-6 bg-background rounded-lg border p-6"
      >
        ${createFields.map(generateInput).join('\n')}

        <Button 
          type="submit"
          disabled={isSaving}
          className="w-full"
        >
          {isSaving ? 'Creating...' : '${createButtonText}'}
        </Button>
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
