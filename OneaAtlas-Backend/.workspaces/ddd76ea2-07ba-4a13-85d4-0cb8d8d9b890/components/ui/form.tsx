import * as React from 'react';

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
