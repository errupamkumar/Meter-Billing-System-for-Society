'use client';

/**
 * Compose targeted notifications. Admins can target any audience; staff target residents only
 * (same target lists and validation as v1). The list below is the signed-in user's own inbox:
 * v1 labelled it "recently sent", but the endpoint returns notifications received by the caller.
 */
import * as React from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SelectField, TextareaField, TextField } from '@/components/ui/form';
import { FormDialog } from '@/components/shared/dialogs';
import { PageHeader } from '@/components/shared/page';
import type { AccountRole, CreateNotificationRequest, NotificationTargetType } from '@/types/api';
import { useBuildingsInComplex, useComplexLookup, useResidentsFromUnits } from '@/features/property/api';
import { useUsersByRole } from '@/features/people/api';
import { useSendNotification } from './api';
import { ChannelPreferences } from './channel-preferences';
import { NotificationInbox } from './inbox';

type Portal = 'admin' | 'staff';

const TARGETS: Record<Portal, { value: NotificationTargetType; label: string }[]> = {
  admin: [
    { value: 'USER', label: 'A specific person' },
    { value: 'BUILDING', label: 'All residents of a building' },
    { value: 'COMPLEX', label: 'All residents of a complex' },
    { value: 'ROLE', label: 'Everyone with a role' },
    { value: 'ALL_RESIDENTS', label: 'All residents' },
    { value: 'ALL_STAFF', label: 'All staff' },
    { value: 'GLOBAL', label: 'Everyone' },
  ],
  staff: [
    { value: 'USER', label: 'A specific resident' },
    { value: 'BUILDING', label: 'All residents of a building' },
    { value: 'COMPLEX', label: 'All residents of a complex' },
    { value: 'ALL_RESIDENTS', label: 'All residents' },
  ],
};

const schema = z
  .object({
    title: z.string().trim().min(5, 'Title must be at least 5 characters').max(255, 'Title is too long'),
    message: z.string().trim().min(10, 'Message must be at least 10 characters'),
    targetType: z.enum(['USER', 'BUILDING', 'COMPLEX', 'ROLE', 'ALL_RESIDENTS', 'ALL_STAFF', 'GLOBAL'], { error: 'Choose who receives it' }),
    targetUserId: z.string().nullable().optional(),
    targetBuildingId: z.string().nullable().optional(),
    targetComplexId: z.string().nullable().optional(),
    targetRole: z.enum(['ADMIN', 'STAFF', 'RESIDENT']).nullable().optional(),
  })
  .superRefine((d, ctx) => {
    if (d.targetType === 'USER' && !d.targetUserId) ctx.addIssue({ code: 'custom', path: ['targetUserId'], message: 'Select the person' });
    if (d.targetType === 'BUILDING' && !d.targetBuildingId) ctx.addIssue({ code: 'custom', path: ['targetBuildingId'], message: 'Select the building' });
    if (d.targetType === 'COMPLEX' && !d.targetComplexId) ctx.addIssue({ code: 'custom', path: ['targetComplexId'], message: 'Select the complex' });
    if (d.targetType === 'ROLE' && !d.targetRole) ctx.addIssue({ code: 'custom', path: ['targetRole'], message: 'Select the role' });
  });
type Values = z.infer<typeof schema>;
const blank: Values = { title: '', message: '', targetType: undefined as unknown as Values['targetType'] };

function ManageNotifications({ portal }: { portal: Portal }) {
  const [open, setOpen] = React.useState(false);
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: blank });
  const targetType = useWatch({ control: form.control, name: 'targetType' });
  const complexId = useWatch({ control: form.control, name: 'targetComplexId' }) ?? undefined;
  const pickingPerson = open && targetType === 'USER';
  // Admins pick from all accounts; staff cannot list accounts (403 in v1 too), so they pick residents from units.
  const accounts = useUsersByRole(['ADMIN', 'STAFF', 'RESIDENT'], pickingPerson && portal === 'admin');
  const unitResidents = useResidentsFromUnits(pickingPerson && portal === 'staff');
  const people =
    portal === 'admin'
      ? { isLoading: accounts.isLoading, data: (accounts.data ?? []).map((u) => ({ value: u.id, label: `${u.name} · ${u.email}` })) }
      : unitResidents;
  const complexes = useComplexLookup();
  const buildings = useBuildingsInComplex(targetType === 'BUILDING' ? complexId : undefined);
  const send = useSendNotification(() => {
    setOpen(false);
    form.reset(blank);
  });

  const onSubmit = (v: Values) => {
    const body: CreateNotificationRequest = { title: v.title, message: v.message, targetType: v.targetType };
    if (v.targetType === 'USER') body.targetUserId = v.targetUserId ?? undefined;
    if (v.targetType === 'BUILDING') body.targetBuildingId = v.targetBuildingId ?? undefined;
    if (v.targetType === 'COMPLEX') body.targetComplexId = v.targetComplexId ?? undefined;
    if (v.targetType === 'ROLE') body.targetRole = (v.targetRole ?? undefined) as AccountRole | undefined;
    send.mutate(body);
  };

  const resetTargets = () => {
    form.setValue('targetUserId', null);
    form.setValue('targetBuildingId', null);
    form.setValue('targetComplexId', null);
    form.setValue('targetRole', null);
  };

  return (
    <>
      <PageHeader
        title="Notifications"
        description={portal === 'admin' ? 'Send a notice to a person, a building, a role or the whole society.' : 'Send a notice to residents.'}
        actions={
          <Button onClick={() => setOpen(true)}>
            <Send /> New notification
          </Button>
        }
      />
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <NotificationInbox title="Your notifications" />
        <ChannelPreferences />
      </div>

      <FormDialog open={open} onOpenChange={setOpen} title="New notification" description="Recipients see it in their inbox and in real time if they are online." form={form} onSubmit={onSubmit} submitLabel="Send notification" pending={send.isPending}>
        <TextField<Values> name="title" label="Title" required placeholder="Water supply interruption" />
        <TextareaField<Values> name="message" label="Message" required rows={4} placeholder="What is happening, when, and what residents should do" />
        <SelectField<Values> name="targetType" label="Send to" required options={TARGETS[portal]} onValueChange={resetTargets} />
        {targetType === 'USER' && (
          <SelectField<Values>
            name="targetUserId"
            label={portal === 'admin' ? 'Person' : 'Resident'}
            required
            placeholder={people.isLoading ? 'Loading' : 'Select'}
            options={people.data}
          />
        )}
        {(targetType === 'COMPLEX' || targetType === 'BUILDING') && (
          <SelectField<Values>
            name="targetComplexId"
            label="Complex"
            required={targetType === 'COMPLEX'}
            options={(complexes.data ?? []).map((c) => ({ value: c.id, label: c.name }))}
            onValueChange={() => form.setValue('targetBuildingId', null)}
          />
        )}
        {targetType === 'BUILDING' && (
          <SelectField<Values>
            name="targetBuildingId"
            label="Building"
            required
            disabled={!complexId}
            placeholder={complexId ? 'Select a building' : 'Select a complex first'}
            options={(buildings.data ?? []).map((b) => ({ value: b.id, label: b.name }))}
          />
        )}
        {targetType === 'ROLE' && (
          <SelectField<Values>
            name="targetRole"
            label="Role"
            required
            options={[
              { value: 'ADMIN', label: 'Admins' },
              { value: 'STAFF', label: 'Staff' },
              { value: 'RESIDENT', label: 'Residents' },
            ]}
          />
        )}
      </FormDialog>
    </>
  );
}

export function NotificationsAdminPage() {
  return <ManageNotifications portal="admin" />;
}

export function NotificationsStaffPage() {
  return <ManageNotifications portal="staff" />;
}
