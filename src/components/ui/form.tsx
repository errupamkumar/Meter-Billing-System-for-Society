'use client';

/**
 * react-hook-form bindings. Feature forms use the declarative field helpers
 * (`<TextField name="email" label="Email" />`) instead of hand-wiring Controller/label/error each time.
 */
import * as React from 'react';
import {
  Controller,
  FormProvider,
  useFormContext,
  type ControllerRenderProps,
  type FieldPath,
  type FieldValues,
} from 'react-hook-form';
import { cn } from '@/lib/utils';
import { Input, Textarea } from './input';
import { Label } from './primitives';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './select';
import { Checkbox, Switch } from './toggles';

export const Form = FormProvider;

export interface Option {
  value: string;
  label: string;
}

interface FieldShellProps {
  id: string;
  label?: React.ReactNode;
  description?: React.ReactNode;
  error?: string;
  className?: string;
  children: React.ReactNode;
  required?: boolean;
}

/** Label + control + help text + error, with ARIA wiring. Usable without react-hook-form. */
export function FieldShell({ id, label, description, error, className, children, required }: FieldShellProps) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {label && (
        <div className="flex items-baseline gap-0.5">
          <Label htmlFor={id}>{label}</Label>
          {/* Outside the label so the accessible name stays clean; aria-required carries the meaning. */}
          {required && (
            <span aria-hidden="true" className="text-[13px] text-muted-foreground">
              *
            </span>
          )}
        </div>
      )}
      {children}
      {description && !error && (
        <p id={`${id}-description`} className="text-xs text-muted-foreground">
          {description}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

interface BaseFieldProps<T extends FieldValues> {
  name: FieldPath<T>;
  label?: React.ReactNode;
  description?: React.ReactNode;
  className?: string;
  disabled?: boolean;
  required?: boolean;
}

function useField<T extends FieldValues>(name: FieldPath<T>) {
  const { control, formState } = useFormContext<T>();
  const id = `field-${String(name).replace(/\./g, '-')}`;
  const segments = String(name).split('.');
  let err: unknown = formState.errors;
  for (const s of segments) err = (err as Record<string, unknown> | undefined)?.[s];
  const message = (err as { message?: string } | undefined)?.message;
  return { control, id, message };
}

function aria(id: string, error?: string, hasDescription?: boolean, required?: boolean) {
  return {
    id,
    'aria-required': required || undefined,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? `${id}-error` : hasDescription ? `${id}-description` : undefined,
  };
}

export function TextField<T extends FieldValues>({
  name,
  label,
  description,
  className,
  disabled,
  required,
  ...input
}: BaseFieldProps<T> & Omit<React.ComponentProps<'input'>, 'name'>) {
  const { control, id, message } = useField<T>(name);
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <FieldShell id={id} label={label} description={description} error={message} className={className} required={required}>
          <Input
            {...input}
            {...aria(id, message, !!description, required)}
            name={field.name}
            ref={field.ref}
            onBlur={field.onBlur}
            value={field.value ?? ''}
            onChange={(e) => field.onChange(e.target.value)}
            disabled={disabled}
          />
        </FieldShell>
      )}
    />
  );
}

/** Numeric input that stores a number (or null when empty) in the form state. */
export function NumberField<T extends FieldValues>({
  name,
  label,
  description,
  className,
  disabled,
  required,
  ...input
}: BaseFieldProps<T> & Omit<React.ComponentProps<'input'>, 'name' | 'type'>) {
  const { control, id, message } = useField<T>(name);
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <FieldShell id={id} label={label} description={description} error={message} className={className} required={required}>
          <Input
            inputMode="decimal"
            {...input}
            type="number"
            {...aria(id, message, !!description, required)}
            name={field.name}
            ref={field.ref}
            onBlur={field.onBlur}
            disabled={disabled}
            value={field.value === null || field.value === undefined || Number.isNaN(field.value) ? '' : String(field.value)}
            onChange={(e) => field.onChange(e.target.value === '' ? null : Number(e.target.value))}
          />
        </FieldShell>
      )}
    />
  );
}

export function TextareaField<T extends FieldValues>({
  name,
  label,
  description,
  className,
  disabled,
  required,
  ...input
}: BaseFieldProps<T> & Omit<React.ComponentProps<'textarea'>, 'name'>) {
  const { control, id, message } = useField<T>(name);
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <FieldShell id={id} label={label} description={description} error={message} className={className} required={required}>
          <Textarea
            {...input}
            {...aria(id, message, !!description, required)}
            name={field.name}
            ref={field.ref}
            onBlur={field.onBlur}
            disabled={disabled}
            value={field.value ?? ''}
            onChange={(e) => field.onChange(e.target.value)}
          />
        </FieldShell>
      )}
    />
  );
}

/**
 * Select bound to a string field. `emptyOption` adds a choice that stores `null`
 * (Radix Select cannot hold an empty-string value).
 */
export function SelectField<T extends FieldValues>({
  name,
  label,
  description,
  className,
  disabled,
  required,
  options,
  placeholder = 'Select',
  emptyOption,
  onValueChange,
}: BaseFieldProps<T> & {
  options: Option[];
  placeholder?: string;
  emptyOption?: string;
  onValueChange?: (value: string | null) => void;
}) {
  const { control, id, message } = useField<T>(name);
  const EMPTY = '__none__';
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }: { field: ControllerRenderProps<T, FieldPath<T>> }) => (
        <FieldShell id={id} label={label} description={description} error={message} className={className} required={required}>
          <Select
            value={field.value === null || field.value === undefined || field.value === '' ? (emptyOption ? EMPTY : '') : String(field.value)}
            onValueChange={(v) => {
              const next = v === EMPTY ? null : v;
              field.onChange(next);
              onValueChange?.(next);
            }}
            disabled={disabled}
            name={field.name}
          >
            <SelectTrigger {...aria(id, message, !!description, required)} ref={field.ref} onBlur={field.onBlur}>
              <SelectValue placeholder={placeholder} />
            </SelectTrigger>
            <SelectContent>
              {emptyOption && <SelectItem value={EMPTY}>{emptyOption}</SelectItem>}
              {options.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FieldShell>
      )}
    />
  );
}

export function SwitchField<T extends FieldValues>({
  name,
  label,
  description,
  className,
  disabled,
}: BaseFieldProps<T>) {
  const { control, id } = useField<T>(name);
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <div className={cn('flex items-start justify-between gap-4 rounded-md border px-3 py-2.5', className)}>
          <div className="flex flex-col gap-0.5">
            <Label htmlFor={id}>{label}</Label>
            {description && <p className="text-xs text-muted-foreground">{description}</p>}
          </div>
          <Switch id={id} checked={!!field.value} onCheckedChange={field.onChange} disabled={disabled} />
        </div>
      )}
    />
  );
}

export function CheckboxField<T extends FieldValues>({ name, label, className, disabled }: BaseFieldProps<T>) {
  const { control, id } = useField<T>(name);
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <div className={cn('flex items-center gap-2', className)}>
          <Checkbox id={id} checked={!!field.value} onCheckedChange={(v) => field.onChange(v === true)} disabled={disabled} />
          <Label htmlFor={id} className="font-normal">
            {label}
          </Label>
        </div>
      )}
    />
  );
}
