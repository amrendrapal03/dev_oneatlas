import * as React from 'react';
import { cn } from '@/lib/utils';

export function Popover({ children }: { children: React.ReactNode }) {
  return <div className="relative inline-block">{children}</div>;
}

export function PopoverTrigger({ children, asChild, ...props }: any) {
  return <button className="inline-flex items-center" {...props}>{children}</button>;
}

export function PopoverContent({ children, className, align = 'center', sideOffset = 4, ...props }: any) {
  return (
    <div
      className={cn(
        'absolute z-50 min-w-[8rem] overflow-hidden rounded-md border bg-white p-4 text-slate-950 shadow-md outline-none mt-2',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
