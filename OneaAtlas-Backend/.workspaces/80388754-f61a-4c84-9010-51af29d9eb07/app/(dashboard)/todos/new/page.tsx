'use client';

import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { ChevronLeft } from 'lucide-react';
import Link from 'next/link';

import { Button } from '@/components/ui/button';

export default function CreateTodoPage() {
  const router = useRouter();
  const { register, handleSubmit } = useForm();
  const [isSaving, setIsSaving] = React.useState(false);

  const onSubmit = async (values: unknown) => {
    setIsSaving(true);
    try {
      const response = await fetch('/api/todos', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(values),
      });

      if (!response.ok) {
        toast.error('Could not create Todo');
        return;
      }

      toast.success('Todo created successfully');
      router.push('/todos');
    } catch (error) {
      toast.error('An error occurred');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="p-6 max-w-2xl space-y-6">
      <Button variant="ghost" asChild className="gap-2">
        <Link href="/todos">
          <ChevronLeft className="h-4 w-4" />
          Back to Todos
        </Link>
      </Button>

      <div>
        <h1 className="text-3xl font-bold">Create Todo</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Add a new todo to your system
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

<div className="flex flex-col gap-2">
  <label className="font-medium">Completed</label>
  <input 
    type="text" 
    {...register('completed')} 
    placeholder="Enter completed..."
    className="border rounded-md p-2" 
  />
</div>

<div className="flex flex-col gap-2">
  <label className="font-medium">Priority</label>
  <select 
    {...register('priority')} 
    placeholder="Select priority level"
    className="border rounded-md p-2"
  >
    <option value="">Select priority...</option>
    <option value="">Select an option</option>
  </select>
</div>

        <Button 
          type="submit"
          disabled={isSaving}
          className="w-full"
        >
          {isSaving ? 'Creating...' : 'Create Todo'}
        </Button>
      </form>
    </div>
  );
}
