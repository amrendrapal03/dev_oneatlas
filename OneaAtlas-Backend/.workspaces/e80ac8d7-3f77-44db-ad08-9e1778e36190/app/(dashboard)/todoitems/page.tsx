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

export default function TodoitemsPage() {
  const { data = [], isLoading, isError } = useQuery({
    queryKey: ['todoitems'],
    queryFn: async () => {
      const response = await fetch('/api/todoitems');
      const result = await response.json();
      return result.data ?? [];
    },
  });

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Todoitems</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage your todoitems
          </p>
        </div>

        <Button asChild>
          <Link href="./todoitems/new" className="gap-2">
            <Plus className="h-4 w-4" />
            Create Todoitem
          </Link>
        </Button>
      </div>

      {isLoading ? (
        <div className="rounded-md border p-8 text-sm text-muted-foreground">
          Loading todoitems...
        </div>
      ) : isError ? (
        <div className="rounded-md border border-red-200 bg-red-50 p-8 text-sm text-red-700">
          Unable to load todoitems. Please try again.
        </div>
      ) : data.length === 0 ? (
        <div className="rounded-md border border-dashed p-8 text-center">
          <p className="font-medium">No todoitem yet. Create your first one </p>
          <p className="text-sm text-muted-foreground mt-1">
            No todoitem yet. Create your first one to get started.
          </p>
          <Button asChild className="mt-4">
            <Link href="./todoitems/new">
              Create Your First Todoitem
            </Link>
          </Button>
        </div>
      ) : (
        <DataTable columns={columns} data={data} />
      )}
    </div>
  );
}
