import * as React from 'react';
import { cn } from '@/lib/utils';

export function Command({ children, className, ...props }: any) {
  return <div className={cn('flex h-full w-full flex-col overflow-hidden rounded-md bg-white text-slate-950', className)} {...props}>{children}</div>;
}

export function CommandInput({ className, placeholder, ...props }: any) {
  return (
    <div className="flex items-center border-b px-3">
      <input
        className={cn('flex h-11 w-full rounded-md bg-transparent py-3 text-sm outline-none placeholder:text-slate-500 disabled:cursor-not-allowed disabled:opacity-50', className)}
        placeholder={placeholder}
        {...props}
      />
    </div>
  );
}

export function CommandList({ children, className, ...props }: any) {
  return <div className={cn('max-h-[300px] overflow-y-auto overflow-x-hidden', className)} {...props}>{children}</div>;
}

export function CommandEmpty({ children, ...props }: any) {
  return <div className="py-6 text-center text-sm" {...props}>{children ?? 'No results found.'}</div>;
}

export function CommandGroup({ children, heading, className, ...props }: any) {
  return (
    <div className={cn('overflow-hidden p-1 text-slate-950', className)} {...props}>
      {heading && <div className="px-2 py-1.5 text-xs font-medium text-slate-500">{heading}</div>}
      {children}
    </div>
  );
}

export function CommandItem({ children, className, ...props }: any) {
  return (
    <div
      className={cn(
        'relative flex cursor-default select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none hover:bg-slate-100 data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function CommandDialog({ children, ...props }: any) {
  return <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center"><div className="w-full max-w-lg border bg-white p-6 shadow-lg duration-200 sm:rounded-lg" {...props}>{children}</div></div>;
}
