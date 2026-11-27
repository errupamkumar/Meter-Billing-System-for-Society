'use client';

import * as React from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/input';
import { Label } from '@/components/ui/primitives';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ErrorState, LoadingRows } from '@/components/shared/page';
import { StatusBadge, TICKET_PRIORITY, TICKET_STATUS } from '@/components/shared/status';
import { formatDateTime, humanize } from '@/lib/format';
import type { TicketStatus } from '@/types/api';
import { STATUSES, useTicket, useTicketMutations } from './api';

/** Reply box; keyed by ticket so a draft never carries over to another ticket. */
function ReplyForm({ ticketId }: { ticketId: string }) {
  const { comment } = useTicketMutations();
  const [text, setText] = React.useState('');
  const tooLong = text.length > 2000;
  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (!text.trim() || tooLong) return;
        comment.mutate({ id: ticketId, text: text.trim() }, { onSuccess: () => setText('') });
      }}
    >
      <Label htmlFor="ticket-reply">Reply</Label>
      <Textarea id="ticket-reply" rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder="Type your reply or update" aria-invalid={tooLong || undefined} />
      {tooLong && <p className="text-xs text-destructive">Comment is too long (2,000 characters at most)</p>}
      <Button type="submit" size="sm" className="self-start" loading={comment.isPending} disabled={!text.trim() || tooLong}>
        Post reply
      </Button>
    </form>
  );
}

/** Ticket conversation. Staff can change status; residents can comment while it is not closed (v1 rule). */
export function TicketDialog({ ticketId, onClose, staffView }: { ticketId: string | null; onClose: () => void; staffView: boolean }) {
  const { data: t, isLoading, error, refetch } = useTicket(ticketId);
  const { setStatus } = useTicketMutations();
  const canComment = staffView || (t && t.status !== 'CLOSED');

  return (
    <Dialog open={!!ticketId} onOpenChange={(o) => !o && onClose()}>
      <DialogContent size="lg">
        <DialogHeader>
          <DialogTitle>{t?.title ?? 'Ticket'}</DialogTitle>
          {t && (
            <DialogDescription asChild>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <StatusBadge map={TICKET_STATUS} value={t.status} />
                <StatusBadge map={TICKET_PRIORITY} value={t.priority} />
                <span>{humanize(t.category)}</span>
                <span>· {t.residentName}</span>
                <span>· opened {formatDateTime(t.createdAt)}</span>
                {t.assignedStaffName && <span>· assigned to {t.assignedStaffName}</span>}
              </div>
            </DialogDescription>
          )}
        </DialogHeader>
        <DialogBody className="flex flex-col gap-5 pb-5">
          {isLoading ? (
            <LoadingRows rows={4} className="p-0" />
          ) : error || !t ? (
            <ErrorState error={error} onRetry={refetch} />
          ) : (
            <>
              <div className="rounded-md border bg-raised/50 px-4 py-3 text-sm whitespace-pre-wrap">{t.description}</div>
              {staffView && (
                <div className="flex items-center gap-3">
                  <Label htmlFor="ticket-status">Status</Label>
                  <Select value={t.status} onValueChange={(v) => setStatus.mutate({ id: t.id, status: v as TicketStatus })} disabled={setStatus.isPending}>
                    <SelectTrigger id="ticket-status" className="w-44">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {STATUSES.map((s) => (
                        <SelectItem key={s.value} value={s.value}>
                          {s.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              <div>
                <p className="mb-2 text-xs text-muted-foreground">Conversation · {t.comments?.length ?? 0}</p>
                {!t.comments?.length ? (
                  <p className="text-[13px] text-subtle">No replies yet.</p>
                ) : (
                  <ol className="flex flex-col gap-3">
                    {t.comments.map((c) => (
                      <li key={c.id} className="rounded-md border px-3 py-2">
                        <p className="text-[13px]">
                          <span className="font-medium">{c.commenterName}</span>
                          <span className="ml-2 text-xs text-muted-foreground">{formatDateTime(c.createdAt)}</span>
                        </p>
                        <p className="mt-1 text-sm whitespace-pre-wrap">{c.text}</p>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
              {canComment && <ReplyForm key={t.id} ticketId={t.id} />}
            </>
          )}
        </DialogBody>
        <DialogFooter>
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
