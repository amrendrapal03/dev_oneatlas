'use client';
export const dynamic = "force-dynamic";
export const revalidate = 0;

import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { ChevronLeft } from 'lucide-react';
import Link from 'next/link';

import { Button } from '@/components/ui/button';

export default function CreateUserPage() {
  const router = useRouter();
  const { register, handleSubmit } = useForm();
  const [isSaving, setIsSaving] = React.useState(false);

  const onSubmit = async (values: unknown) => {
    setIsSaving(true);
    try {
      const response = await fetch('/api/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(values),
      });

      if (!response.ok) {
        toast.error('Could not create User');
        return;
      }

      toast.success('User created successfully');
      router.push('/users');
    } catch (error) {
      toast.error('An error occurred');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="p-6 max-w-2xl space-y-6">
      <Button variant="ghost" asChild className="gap-2">
        <Link href="/users">
          <ChevronLeft className="h-4 w-4" />
          Back to Users
        </Link>
      </Button>

      <div>
        <h1 className="text-3xl font-bold">Create User</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Add a new user to your system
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
          {isSaving ? 'Creating...' : 'Create User'}
        </Button>
      </form>
    </div>
  );
}
