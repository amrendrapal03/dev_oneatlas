'use client';
export const dynamic = "force-dynamic";
export const revalidate = 0;

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { ChevronLeft } from 'lucide-react';

import { Button } from '@/components/ui/button';

export default function UserDetailPage() {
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

      toast.success('User updated successfully');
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
        <Link href="/users">
          <ChevronLeft className="h-4 w-4" />
          Back to Users
        </Link>
      </Button>

      <div>
        <h1 className="text-3xl font-bold">Edit User</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Update user details
        </p>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-6 bg-background rounded-lg border p-6"
      >
        
<div className="flex flex-col gap-2">
  <label className="font-medium">Email</label>
  <input 
    type="email" 
    {...register('email')} 
    placeholder="Enter your email address"
    className="border rounded-md p-2" 
  />
</div>

<div className="flex flex-col gap-2">
  <label className="font-medium">Name</label>
  <input 
    type="text" 
    {...register('name')} 
    placeholder="Enter name"
    className="border rounded-md p-2" 
  />
</div>

        <Button 
          type="submit"
          disabled={isSaving}
          className="w-full"
        >
          {isSaving ? 'Saving...' : 'Update User'}
        </Button>
      </form>
    </div>
  );
}
