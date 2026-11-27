'use client';

import * as React from 'react';
import { Ellipsis } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/menu';

export interface RowAction {
  label: string;
  icon?: React.ElementType;
  onSelect: () => void;
  destructive?: boolean;
  hidden?: boolean;
  disabled?: boolean;
}

/** "More" menu at the end of a table row. Destructive actions are separated and listed last. */
export function RowActions({ actions, label = 'Row actions' }: { actions: RowAction[]; label?: string }) {
  const visible = actions.filter((a) => !a.hidden);
  const normal = visible.filter((a) => !a.destructive);
  const destructive = visible.filter((a) => a.destructive);
  if (!visible.length) return null;
  const render = (a: RowAction) => {
    const Icon = a.icon;
    return (
      <DropdownMenuItem key={a.label} onSelect={a.onSelect} destructive={a.destructive} disabled={a.disabled}>
        {Icon && <Icon strokeWidth={1.5} />}
        {a.label}
      </DropdownMenuItem>
    );
  };
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={label}>
          <Ellipsis strokeWidth={1.5} />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        {normal.map(render)}
        {normal.length > 0 && destructive.length > 0 && <DropdownMenuSeparator />}
        {destructive.map(render)}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
