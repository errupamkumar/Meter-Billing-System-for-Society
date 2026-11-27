/**
 * Single source of truth for how domain statuses look. To restyle or relabel a status, edit the
 * map here; every table, card and dialog picks it up.
 */
import { Badge, type BadgeTone } from '@/components/ui/primitives';
import { humanize } from '@/lib/format';
import type {
  AccountStatus,
  BookingStatus,
  TicketPriority,
  TicketStatus,
  UnitBillStatus,
} from '@/types/api';

type StatusSpec = { tone: BadgeTone; label?: string };

/** v1 showed GENERATED and SENT bills to residents as "Due"; that wording is kept. */
export const BILL_STATUS: Record<UnitBillStatus, StatusSpec> = {
  NOT_GENERATED: { tone: 'neutral', label: 'Not generated' },
  DRAFT: { tone: 'neutral' },
  GENERATED: { tone: 'info', label: 'Due' },
  SENT: { tone: 'info', label: 'Due' },
  PARTIALLY_PAID: { tone: 'warning' },
  PAID: { tone: 'success' },
  OVERDUE: { tone: 'danger' },
  CANCELLED: { tone: 'neutral' },
};

export const TICKET_STATUS: Record<TicketStatus, StatusSpec> = {
  OPEN: { tone: 'info' },
  IN_PROGRESS: { tone: 'progress' },
  RESOLVED: { tone: 'success' },
  CLOSED: { tone: 'neutral' },
};

export const TICKET_PRIORITY: Record<TicketPriority, StatusSpec> = {
  LOW: { tone: 'neutral' },
  MEDIUM: { tone: 'neutral' },
  HIGH: { tone: 'warning' },
  URGENT: { tone: 'danger' },
};

export const BOOKING_STATUS: Record<BookingStatus, StatusSpec> = {
  PENDING: { tone: 'warning', label: 'Awaiting approval' },
  APPROVED: { tone: 'success' },
  REJECTED: { tone: 'danger' },
  CANCELLED: { tone: 'neutral' },
  COMPLETED: { tone: 'neutral' },
};

export const ACCOUNT_STATUS: Record<AccountStatus, StatusSpec> = {
  ACTIVE: { tone: 'success' },
  INACTIVE: { tone: 'neutral' },
};

export function StatusBadge<K extends string>({
  map,
  value,
  className,
}: {
  map: Record<K, StatusSpec>;
  value: K | null | undefined;
  className?: string;
}) {
  if (!value) return <span className="text-muted-foreground">—</span>;
  const spec = map[value] ?? { tone: 'neutral' as const };
  return (
    <Badge tone={spec.tone} className={className}>
      {spec.label ?? humanize(value)}
    </Badge>
  );
}

/** Bills in these states can be paid by the resident (unchanged from v1). */
export const PAYABLE_BILL_STATUSES: readonly UnitBillStatus[] = ['GENERATED', 'SENT', 'OVERDUE', 'PARTIALLY_PAID'];
