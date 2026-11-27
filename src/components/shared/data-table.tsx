'use client';

/**
 * Generic, column-driven table with loading, error and empty states built in.
 * Feature pages declare `columns` and hand over rows; layout and states stay consistent.
 */
import * as React from 'react';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/primitives';
import { EmptyState, ErrorState, LoadingRows } from './page';

export interface Column<T> {
  key: string;
  header: React.ReactNode;
  cell: (row: T) => React.ReactNode;
  align?: 'left' | 'right' | 'center';
  className?: string;
  headerClassName?: string;
}

export function DataTable<T>({
  columns,
  rows,
  getRowId,
  loading,
  error,
  onRetry,
  empty,
  rowClassName,
  caption,
}: {
  columns: Column<T>[];
  rows: T[] | undefined;
  getRowId: (row: T) => string;
  loading?: boolean;
  error?: unknown;
  onRetry?: () => void;
  empty?: { icon?: React.ElementType; title: string; description?: React.ReactNode; action?: React.ReactNode };
  rowClassName?: (row: T) => string | undefined;
  caption?: string;
}) {
  if (error) return <ErrorState error={error} onRetry={onRetry} />;
  if (loading && !rows?.length) return <LoadingRows />;
  if (!rows || rows.length === 0) {
    return <EmptyState icon={empty?.icon} title={empty?.title ?? 'Nothing here yet'} description={empty?.description} action={empty?.action} />;
  }
  const alignClass = (a?: Column<T>['align']) => (a === 'right' ? 'text-right' : a === 'center' ? 'text-center' : 'text-left');
  return (
    <Table aria-label={caption}>
      <TableHeader>
        <tr>
          {columns.map((c) => (
            <TableHead key={c.key} className={cn(alignClass(c.align), c.headerClassName)}>
              {c.header}
            </TableHead>
          ))}
        </tr>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={getRowId(row)} className={rowClassName?.(row)}>
            {columns.map((c) => (
              <TableCell key={c.key} className={cn(alignClass(c.align), c.className)}>
                {c.cell(row)}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

// ---------------------------------------------------------------- toolbar pieces
export function SearchInput({
  value,
  onChange,
  placeholder = 'Search',
  className,
  label = 'Search',
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  className?: string;
  label?: string;
}) {
  return (
    <div className={cn('relative w-full sm:w-72', className)}>
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" strokeWidth={1.5} />
      <Input type="search" aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="pl-9" />
    </div>
  );
}

export function Toolbar({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn('flex flex-col gap-2 border-b px-5 py-3 sm:flex-row sm:flex-wrap sm:items-center', className)}>{children}</div>;
}

export function Pagination({
  page,
  totalPages,
  totalElements,
  onPageChange,
  disabled,
}: {
  page: number;
  totalPages: number;
  totalElements?: number;
  onPageChange: (page: number) => void;
  disabled?: boolean;
}) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between gap-4 border-t px-5 py-3 text-[13px] text-subtle">
      <span className="tabular">
        Page {page + 1} of {totalPages}
        {totalElements !== undefined && <span className="text-muted-foreground"> · {totalElements} records</span>}
      </span>
      <div className="flex gap-1">
        <Button variant="secondary" size="sm" onClick={() => onPageChange(page - 1)} disabled={disabled || page === 0}>
          <ChevronLeft /> Previous
        </Button>
        <Button variant="secondary" size="sm" onClick={() => onPageChange(page + 1)} disabled={disabled || page >= totalPages - 1}>
          Next <ChevronRight />
        </Button>
      </div>
    </div>
  );
}

/** Case-insensitive match of `query` against any of the given fields. */
export function matchesQuery(query: string, ...fields: (string | number | null | undefined)[]) {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return fields.some((f) => f !== null && f !== undefined && String(f).toLowerCase().includes(q));
}
