import type { GeneratedFile } from '../../shared/types/generation.types';

const file = (filePath: string, content: string): GeneratedFile => ({
  filePath,
  content,
  fileType: 'support',
});

export const generateSupportFiles = (): GeneratedFile[] => [
  file(
    'package.json',
    `{
  "scripts": {
    "build": "next build",
    "type-check": "tsc --noEmit",
    "lint": "next lint",
    "prisma:validate": "prisma validate"
  },
  "dependencies": {
    "@clerk/nextjs": "^7.3.5",
    "@hookform/resolvers": "^5.2.2",
    "@prisma/client": "^6.0.0",
    "@tanstack/react-query": "^5.0.0",
    "clsx": "^2.1.1",
    "next": "^15.0.0",
    "react": "^19.0.0",
    "react-dom": "^19.0.0",
    "react-hook-form": "^7.0.0",
    "sonner": "^2.0.0",
    "tailwind-merge": "^2.5.0",
    "zod": "^3.22.4"
  },
  "devDependencies": {
    "@types/node": "^20.0.0",
    "@types/react": "^18.0.0",
    "prisma": "^6.0.0",
    "typescript": "^5.3.0"
  }
}
`,
  ),
  file(
    'tsconfig.json',
    `{
  "compilerOptions": {
    "target": "ES2020",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "baseUrl": ".",
    "paths": {
      "@/*": ["./*"]
    }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx"],
  "exclude": ["node_modules"]
}
`,
  ),
  file(
    'next-env.d.ts',
    `/// <reference types="next" />
/// <reference types="next/image-types/global" />
`,
  ),
  file(
    'types/prisma-client.d.ts',
    `declare module '@prisma/client' {
  export class PrismaClient {
    [key: string]: any;
  }
}
`,
  ),
  file(
    'lib/utils.ts',
    `import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
`,
  ),
  file(
    'lib/tenant.ts',
    `import { NextRequest } from 'next/server';
import { auth } from '@clerk/nextjs/server';

export async function getTenantId(request: NextRequest): Promise<string> {
  try {
    const session = await auth();
    if (session.orgId) return session.orgId;
    if (session.userId) return session.userId;
  } catch {
    // Generated apps may run before Clerk is configured. Header fallback keeps previews usable.
  }

  const headerTenant =
    request.headers.get('x-org-id') ??
    request.headers.get('x-tenant-id');

  if (headerTenant) return headerTenant;

  throw new Error('Tenant context is required. Configure Clerk organizations or provide x-org-id.');
}
`,
  ),
  file(
    'components/ui/button.tsx',
    `import * as React from 'react';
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
  ),
  file(
    'components/ui/input.tsx',
    `import * as React from 'react';
import { cn } from '@/lib/utils';

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input ref={ref} className={cn('w-full rounded-md border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-black/20', className)} {...props} />
  ),
);
Input.displayName = 'Input';
`,
  ),
  file(
    'components/ui/textarea.tsx',
    `import * as React from 'react';
import { cn } from '@/lib/utils';

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea ref={ref} className={cn('w-full rounded-md border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-black/20', className)} {...props} />
  ),
);
Textarea.displayName = 'Textarea';
`,
  ),
  file(
    'components/ui/switch.tsx',
    `export function Switch({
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
  ),
  file(
    'components/ui/select.tsx',
    `import * as React from 'react';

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
  ),
  file(
    'components/ui/form.tsx',
    `import * as React from 'react';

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
  ),
  file(
    'components/ui/data-table.tsx',
    `export interface DataTableColumn<TData> {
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
`,
  ),
  file(
    'components/providers.tsx',
    `'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { Toaster } from 'sonner';

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <Toaster richColors />
    </QueryClientProvider>
  );
}
`,
  ),
];

export const supportGenerator = {
  generate: generateSupportFiles,
};

export default supportGenerator;
