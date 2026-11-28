import { useQueries, useQuery } from '@tanstack/react-query';
import { keys, useAppMutation } from '@/lib/query';
import { billingApi } from '@/features/billing/api';
import { paymentsApi, totalPaid } from '@/features/payments/api';
import { notificationsApi } from '@/features/notifications/api';
import { useUnits } from '@/features/property/api';
import { bucketOf, outstandingFor, type CollectionRow } from './collections';

/**
 * One period's collection status for a complex, assembled from existing endpoints:
 * eligible-units (status per unit) → each bill (amount, due date) → payments for part-paid bills,
 * and units (owner account for reminders). No backend change; see docs/MARKET-RESEARCH.md for the
 * suggested aggregate endpoint once societies grow past a few hundred units.
 */
export function useCollections(complexId: string | undefined, period: { year: number; month: number }) {
  const params = { complexId, ...period };
  const status = useQuery({
    queryKey: keys.billing.eligible(params),
    queryFn: () => billingApi.eligibleUnits(params),
    enabled: !!complexId,
  });
  const billIds = (status.data ?? []).map((u) => u.existingBillId).filter((id): id is string => !!id);
  const bills = useQueries({
    queries: billIds.map((id) => ({ queryKey: keys.billing.bill(id), queryFn: () => billingApi.bill(id), staleTime: 30_000 })),
  });
  const billById = new Map(bills.filter((q) => q.data).map((q) => [q.data!.id, q.data!]));
  const partIds = (status.data ?? []).filter((u) => u.currentBillStatus === 'PARTIALLY_PAID' && u.existingBillId).map((u) => u.existingBillId!);
  const partPayments = useQueries({
    queries: partIds.map((id) => ({ queryKey: keys.payments.forBill(id), queryFn: () => paymentsApi.forBill(id), staleTime: 30_000 })),
  });
  const paidByBill = new Map(partIds.map((id, i) => [id, partPayments[i]?.data ? totalPaid(partPayments[i].data) : undefined]));
  const units = useUnits();
  const ownerByUnit = new Map(
    (units.data ?? []).map((u) => {
      const owner = u.residents?.find((r) => r.relationshipType === 'OWNER');
      return [u.id, owner] as const;
    }),
  );

  const rows: CollectionRow[] | undefined = status.data?.map((u) => {
    const bucket = bucketOf(u.currentBillStatus);
    const bill = u.existingBillId ? billById.get(u.existingBillId) : undefined;
    const billed = bill ? Number(bill.amountDue ?? 0) : u.existingBillId ? null : 0;
    const paid = u.existingBillId ? paidByBill.get(u.existingBillId) : undefined;
    const partLoading = bucket === 'PARTIALLY_PAID' && paid === undefined;
    const owner = ownerByUnit.get(u.unitId);
    return {
      unitId: u.unitId,
      unitNumber: u.unitNumber,
      residentName: u.residentName,
      buildingName: u.buildingName,
      status: u.currentBillStatus ?? 'NOT_GENERATED',
      bucket,
      billId: u.existingBillId,
      billNumber: bill?.billNumber,
      dueDate: bill?.dueDate,
      billed,
      outstanding: partLoading ? null : outstandingFor(bucket, billed, paid ?? 0),
      ownerUserId: owner?.userId,
      ownerName: owner?.name,
    };
  });

  const detailsLoading = bills.some((q) => q.isLoading) || partPayments.some((q) => q.isLoading);
  return {
    rows,
    billById,
    isLoading: status.isLoading,
    detailsLoading,
    error: status.error ?? bills.find((q) => q.error)?.error,
    refetch: () => void status.refetch(),
  };
}

export function useSendReminder() {
  return useAppMutation({
    mutationFn: (v: { userId: string; title: string; message: string; name?: string | null }) =>
      notificationsApi.send({ title: v.title, message: v.message, targetType: 'USER', targetUserId: v.userId }),
    success: (_d, v) => `Reminder sent${v.name ? ` to ${v.name}` : ''}`,
    successDescription: 'They see it in the app and on the channels they have turned on.',
    error: 'Could not send the reminder',
    invalidate: [keys.notifications.all],
  });
}
