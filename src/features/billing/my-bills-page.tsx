'use client';

import * as React from 'react';
import Link from 'next/link';
import { CreditCard, Eye, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { DataTable, type Column } from '@/components/shared/data-table';
import { PageHeader, Section } from '@/components/shared/page';
import { BILL_STATUS, PAYABLE_BILL_STATUSES, StatusBadge } from '@/components/shared/status';
import { formatCurrency, formatDate, formatNumber, formatPeriod, toNumber } from '@/lib/format';
import type { Bill } from '@/types/api';
import { payHref, useMyBills } from './api';
import { BillDocument, BillStatusLine, DocumentActions } from './bill-document';

export function MyBillsPage() {
  const bills = useMyBills();
  const [viewing, setViewing] = React.useState<Bill | null>(null);
  const rows = [...(bills.data ?? [])].sort((a, b) => b.billYear - a.billYear || b.billMonth - a.billMonth);

  const columns: Column<Bill>[] = [
    {
      key: 'period',
      header: 'Period',
      cell: (b) => (
        <div className="flex flex-col">
          <span className="font-medium">{formatPeriod(b.billYear, b.billMonth)}</span>
          <span className="font-mono text-xs text-muted-foreground">{b.billNumber}</span>
        </div>
      ),
    },
    { key: 'due', header: 'Due date', cell: (b) => formatDate(b.dueDate) },
    { key: 'usage', header: 'Usage', align: 'right', cell: (b) => (toNumber(b.usageKwh) !== null ? `${formatNumber(b.usageKwh)} kWh` : '—') },
    { key: 'amount', header: 'Amount', align: 'right', cell: (b) => <span className="font-medium">{formatCurrency(b.amountDue)}</span> },
    {
      key: 'status',
      header: 'Status',
      cell: (b) => (
        <div className="flex flex-col gap-1">
          <StatusBadge map={BILL_STATUS} value={b.status} />
          {b.status === 'PAID' && b.paymentDate && <span className="text-xs text-muted-foreground">Paid {formatDate(b.paymentDate)}</span>}
        </div>
      ),
    },
    {
      key: 'actions',
      header: <span className="sr-only">Actions</span>,
      align: 'right',
      cell: (b) => (
        <div className="flex justify-end gap-1">
          <Button size="sm" variant="ghost" onClick={() => setViewing(b)} aria-label={`View bill for ${formatPeriod(b.billYear, b.billMonth)}`}>
            <Eye /> View
          </Button>
          {PAYABLE_BILL_STATUSES.includes(b.status) && (
            <Button size="sm" asChild>
              <Link href={payHref(b)}>
                <CreditCard /> Pay
              </Link>
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="Bills" description="Every bill issued for your unit. Open a bill to print it or download a PDF." />
      <Section flush>
        <DataTable
          caption="Your bills"
          columns={columns}
          rows={rows}
          getRowId={(b) => b.id}
          loading={bills.isLoading}
          error={bills.error}
          onRetry={bills.refetch}
          empty={{ icon: FileText, title: 'No bills yet', description: 'Your first bill appears here once the society office generates it.' }}
        />
      </Section>

      <Dialog open={!!viewing} onOpenChange={(o) => !o && setViewing(null)}>
        <DialogContent size="xl">
          {viewing && (
            <>
              <DialogHeader>
                <DialogTitle>{formatPeriod(viewing.billYear, viewing.billMonth)} bill</DialogTitle>
                <div className="mt-1">
                  <BillStatusLine bill={viewing} />
                </div>
              </DialogHeader>
              <DialogBody className="bg-raised/40 py-5">
                <BillDocument bill={viewing} id="resident-bill-document" />
              </DialogBody>
              <DialogFooter className="sm:justify-between">
                <DocumentActions elementId="resident-bill-document" fileName={`Bill-${viewing.billNumber.replace(/\//g, '-')}.pdf`} />
                {PAYABLE_BILL_STATUSES.includes(viewing.status) && (
                  <Button asChild>
                    <Link href={payHref(viewing)}>Pay {formatCurrency(viewing.amountDue)}</Link>
                  </Button>
                )}
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
