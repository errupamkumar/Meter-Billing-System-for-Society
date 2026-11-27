import * as React from 'react';
import { cn } from '@/lib/utils';

export const controlClass =
  'flex w-full min-w-0 rounded-md border border-input bg-card px-3 text-sm text-foreground ' +
  'placeholder:text-muted-foreground transition-[border-color] duration-150 ' +
  'focus-visible:border-ring focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring/30 ' +
  'disabled:cursor-not-allowed disabled:bg-raised disabled:opacity-70 ' +
  'aria-invalid:border-destructive';

export function Input({ className, type = 'text', ...props }: React.ComponentProps<'input'>) {
  return <input type={type} data-slot="input" className={cn(controlClass, 'h-9 py-1 tabular', className)} {...props} />;
}

export function Textarea({ className, ...props }: React.ComponentProps<'textarea'>) {
  return <textarea data-slot="textarea" className={cn(controlClass, 'min-h-20 py-2 leading-5', className)} {...props} />;
}
