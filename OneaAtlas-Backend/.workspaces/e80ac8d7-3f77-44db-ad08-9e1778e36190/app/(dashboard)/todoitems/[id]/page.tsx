'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { ChevronLeft } from 'lucide-react';

import { Button } from '@/components/ui/button';

export default function TodoitemDetailPage() {
  const { register, handleSubmit, reset } = useForm();
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const loadRecord = async () => {
      try {
        const response = await fetch(window.location.pathname.replace(/^\/[^/]+/, '/api'));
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
      const response = await fetch(window.location.pathname.replace(/^\/[^/]+/, '/api'), {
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

      toast.success('Todoitem updated successfully');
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
        <Link href="/todoitems">
          <ChevronLeft className="h-4 w-4" />
          Back to Todoitems
        </Link>
      </Button>

      <div>
        <h1 className="text-3xl font-bold">Edit Todoitem</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Update todoitem details
        </p>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-6 bg-background rounded-lg border p-6"
      >
        
<div className="flex flex-col gap-2">
  <label className="font-medium">Title</label>
  <input 
    type="text" 
    {...register('title')} 
    placeholder="Enter title"
    className="border rounded-md p-2" 
  />
</div>

<div className="flex flex-col gap-2">
  <label className="font-medium">Description</label>
  <textarea 
    {...register('description')} 
    placeholder="Enter a description..."
    className="border rounded-md p-2 min-h-[120px]" 
  />
</div>

<div className="flex flex-col gap-2">
  <label className="font-medium">Date</label>
  <input 
    type="date" 
    {...register('dueDate')} 
    placeholder="Select a date"
    className="border rounded-md p-2" 
  />
</div>

<div className="flex items-center gap-2">
  <input 
    type="checkbox" 
    {...register('isCompleted')}
    className="rounded border-gray-300"
  />
  <label className="font-medium">Is Completed</label>
</div>

<div className="flex flex-col gap-2">
  <label className="font-medium">User Id</label>
  <input 
    type="text" 
    {...register('userId')} 
    placeholder="Enter user id..."
    className="border rounded-md p-2" 
  />
</div>

        <Button 
          type="submit"
          disabled={isSaving}
          className="w-full"
        >
          {isSaving ? 'Saving...' : 'Update Todoitem'}
        </Button>
      </form>
    </div>
  );
}
