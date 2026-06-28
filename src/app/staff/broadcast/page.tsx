'use client';

import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Megaphone, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import type { NotificationChannel, NotificationCategory } from '@/types/modules';

const ALL_CHANNELS: NotificationChannel[] = ['IN_APP', 'EMAIL', 'SMS', 'WHATSAPP', 'PUSH'];
const CATEGORIES: NotificationCategory[] = ['GENERAL', 'BILLING', 'BOOKING', 'MAINTENANCE', 'SOCIAL', 'EMERGENCY'];

export default function StaffBroadcastPage() {
  const { toast } = useToast();
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [category, setCategory] = useState<NotificationCategory>('GENERAL');
  const [channels, setChannels] = useState<NotificationChannel[]>(['IN_APP']);

  const toggle = (ch: NotificationChannel) =>
    setChannels((cur) => (cur.includes(ch) ? cur.filter((c) => c !== ch) : [...cur, ch]));

  const send = useMutation({
    mutationFn: async () => {
      const { data } = await api.post('/notifications/broadcast', { title, message, category, channels });
      return data as { recipients: number; channels: string[] };
    },
    onSuccess: (data) => {
      toast({ title: 'Broadcast sent', description: `Delivered to ${data.recipients} member(s) over ${data.channels.join(', ')}.` });
      setTitle(''); setMessage('');
    },
    onError: (e: any) => toast({ title: 'Could not broadcast', description: e?.response?.data?.message ?? e.message, variant: 'destructive' }),
  });

  const canSend = title && message && channels.length > 0 && !send.isPending;

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold flex items-center gap-2">
        <Megaphone className="h-7 w-7" /> Broadcast Notice
      </h1>
      <p className="text-muted-foreground">Send a message to every member of your society over the selected channels.</p>

      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle>Compose</CardTitle>
          <CardDescription>In-app is live; email/SMS/WhatsApp/push are wired to providers later.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">Title</Label>
            <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Water supply interruption" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="message">Message</Label>
            <Textarea id="message" value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Details…" />
          </div>
          <div className="space-y-2">
            <Label>Category</Label>
            <Select value={category} onValueChange={(v) => setCategory(v as NotificationCategory)}>
              <SelectTrigger className="w-56"><SelectValue /></SelectTrigger>
              <SelectContent>
                {CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Channels</Label>
            <div className="flex flex-wrap gap-4">
              {ALL_CHANNELS.map((ch) => (
                <label key={ch} className="flex items-center gap-2 text-sm">
                  <Checkbox checked={channels.includes(ch)} onCheckedChange={() => toggle(ch)} />
                  {ch}
                </label>
              ))}
            </div>
          </div>
          <Button disabled={!canSend} onClick={() => send.mutate()}>
            {send.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Send Broadcast
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
