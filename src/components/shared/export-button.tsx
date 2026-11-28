'use client';

import * as React from 'react';
import { Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getErrorMessage } from '@/lib/api/errors';
import { downloadCsv, toCsv, type CsvColumn } from '@/lib/csv';
import { notify } from '@/lib/notify';

/** Upper bound for one export request; the toast says when a list was longer. */
export const EXPORT_LIMIT = 1000;

/**
 * "Export CSV" for server-paged lists: fetches every matching row (up to EXPORT_LIMIT) with the
 * page's current filters, not just the visible page.
 */
export function ExportCsvButton<T>({
  fetchRows,
  columns,
  fileName,
  noun,
  disabled,
}: {
  fetchRows: () => Promise<{ rows: T[]; total?: number }>;
  columns: CsvColumn<T>[];
  fileName: string;
  /** plural, e.g. "payments" */
  noun: string;
  disabled?: boolean;
}) {
  const [busy, setBusy] = React.useState(false);
  const run = async () => {
    setBusy(true);
    try {
      const { rows, total } = await fetchRows();
      downloadCsv(fileName, toCsv(rows, columns));
      const capped = total !== undefined && total > rows.length;
      notify.success(
        `${rows.length} ${noun} exported`,
        capped ? `The first ${rows.length} of ${total}. Narrow the filters to export the rest.` : fileName,
      );
    } catch (e) {
      notify.error('Could not export', getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Button variant="secondary" onClick={() => void run()} loading={busy} disabled={disabled}>
      {!busy && <Download />} Export CSV
    </Button>
  );
}
