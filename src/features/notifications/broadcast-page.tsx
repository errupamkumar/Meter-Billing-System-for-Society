'use client';

import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Megaphone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Form, SelectField, TextareaField, TextField } from '@/components/ui/form';
import { Label } from '@/components/ui/primitives';
import { Checkbox } from '@/components/ui/toggles';
import { PageHeader, Section } from '@/components/shared/page';
import { humanize } from '@/lib/format';
import { useAppMutation } from '@/lib/query';
import type { NotificationCategory, NotificationChannel } from '@/types/api';
import { notificationsApi } from './api';

const CHANNELS: { value: NotificationChannel; label: string; hint: string }[] = [
  { value: 'IN_APP', label: 'In-app', hint: 'Inbox and live alert' },
  { value: 'EMAIL', label: 'Email', hint: 'When SMTP is configured' },
  { value: 'SMS', label: 'SMS', hint: 'When Twilio is configured' },
  { value: 'WHATSAPP', label: 'WhatsApp', hint: 'When Twilio is configured' },
  { value: 'PUSH', label: 'Browser push', hint: 'Members who enabled alerts' },
];
const CATEGORIES: NotificationCategory[] = ['GENERAL', 'BILLING', 'BOOKING', 'MAINTENANCE', 'SOCIAL', 'EMERGENCY'];

const schema = z.object({
  title: z.string().trim().min(1, 'Title is required'),
  message: z.string().trim().min(1, 'Message is required'),
  category: z.enum(['GENERAL', 'BILLING', 'BOOKING', 'MAINTENANCE', 'SOCIAL', 'EMERGENCY']),
});
type Values = z.infer<typeof schema>;

export function BroadcastPage() {
  const [channels, setChannels] = React.useState<NotificationChannel[]>(['IN_APP']);
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { title: '', message: '', category: 'GENERAL' } });
  const send = useAppMutation({
    mutationFn: notificationsApi.broadcast,
    success: 'Broadcast sent',
    successDescription: (d) => `Delivered to ${d.recipients} member${d.recipients === 1 ? '' : 's'} over ${d.channels.map((c) => humanize(c)).join(', ')}.`,
    error: 'Could not send the broadcast',
    onSuccess: () => form.reset({ title: '', message: '', category: form.getValues('category') }),
  });

  return (
    <>
      <PageHeader title="Broadcast" description="Send one notice to every member of your society over the channels you choose." />
      <Section className="max-w-2xl">
        <Form {...form}>
          <form onSubmit={form.handleSubmit((v) => send.mutate({ ...v, channels }))} className="flex flex-col gap-5" noValidate>
            <TextField<Values> name="title" label="Title" required placeholder="Water supply interruption" />
            <TextareaField<Values> name="message" label="Message" required rows={5} placeholder="Supply will be off on Saturday from 10:00 to 14:00." />
            <SelectField<Values> name="category" label="Category" options={CATEGORIES.map((c) => ({ value: c, label: humanize(c) }))} className="sm:w-64" />
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 text-[13px] font-medium">Channels</legend>
              {CHANNELS.map((c) => (
                <div key={c.value} className="flex items-center gap-2.5">
                  <Checkbox
                    id={`ch-${c.value}`}
                    checked={channels.includes(c.value)}
                    onCheckedChange={() => setChannels((cur) => (cur.includes(c.value) ? cur.filter((x) => x !== c.value) : [...cur, c.value]))}
                  />
                  <Label htmlFor={`ch-${c.value}`} className="font-normal">
                    {c.label} <span className="ml-1 text-xs text-muted-foreground">{c.hint}</span>
                  </Label>
                </div>
              ))}
              {channels.length === 0 && <p className="text-xs text-destructive">Pick at least one channel</p>}
            </fieldset>
            <div>
              <Button type="submit" loading={send.isPending} disabled={channels.length === 0}>
                {!send.isPending && <Megaphone />} Send broadcast
              </Button>
            </div>
          </form>
        </Form>
      </Section>
    </>
  );
}
