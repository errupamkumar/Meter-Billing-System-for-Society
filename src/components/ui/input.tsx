import * as React from 'react';
import { cn } from '@/lib/utils';

export const controlClass =
  'flex w-full min-w-0 rounded-lg border border-input bg-card px-3 text-sm text-foreground ' +
  'placeholder:text-muted-foreground transition-[border-color,box-shadow] duration-150 hover:border-foreground/30 ' +
  'focus-visible:border-ring focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/15 ' +
  'disabled:cursor-not-allowed disabled:bg-raised disabled:opacity-70 ' +
  'aria-invalid:border-destructive';

export function Input({ className, type = 'text', ...props }: React.ComponentProps<'input'>) {
  return <input type={type} data-slot="input" className={cn(controlClass, 'h-9 py-1 tabular', className)} {...props} />;
}

export function Textarea({ className, ...props }: React.ComponentProps<'textarea'>) {
  return <textarea data-slot="textarea" className={cn(controlClass, 'min-h-20 py-2 leading-5', className)} {...props} />;
}
