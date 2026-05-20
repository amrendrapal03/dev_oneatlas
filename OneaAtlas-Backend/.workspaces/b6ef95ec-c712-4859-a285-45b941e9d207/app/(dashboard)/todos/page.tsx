'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';

import { DataTable } from '@/components/ui/data-table';
import { Button } from '@/components/ui/button';

const columns = [
{
    accessorKey: 'title',
    header: 'Title',
  },
{
    accessorKey: 'description',
    header: 'Description',
  },
{
    accessorKey: 'dueDate',
    header: 'Date',
  },
{
    accessorKey: 'isCompleted',
    header: 'Is Completed',
  }
];

export default function TodosPage() {
  const { data = [], isLoading, isError } = useQuery({
    queryKey: ['todos'],
    queryFn: async () => {
      const response = await fetch('/api/todos');
      const result = await response.json();
      return result.data ?? [];
    },
  });

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Todos</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage your todos
          </p>
        </div>

        <Button asChild>
          <Link href="./todos/new" className="gap-2">
            <Plus className="h-4 w-4" />
            Create Todo
          </Link>
        </Button>
      </div>

      {isLoading ? (
        <div className="rounded-md border p-8 text-sm text-muted-foreground">
          Loading todos...
        </div>
      ) : isError ? (
        <div className="rounded-md border border-red-200 bg-red-50 p-8 text-sm text-red-700">
          Unable to load todos. Please try again.
        </div>
      ) : data.length === 0 ? (
        <div className="rounded-md border border-dashed p-8 text-center">
          <p className="font-medium">No todo yet. Create your first one </p>
          <p className="text-sm text-muted-foreground mt-1">
            No todo yet. Create your first one to get started.
          </p>
          <Button asChild className="mt-4">
            <Link href="./todos/new">
              Create Your First Todo
            </Link>
          </Button>
        </div>
      ) : (
        <DataTable columns={columns} data={data} />
      )}
    </div>
  );
}
