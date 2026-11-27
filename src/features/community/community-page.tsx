'use client';

/**
 * Society channels: posts, comments, likes. Author names are not exposed by the posts API, so
 * authors show as "You" or "Neighbour" (v1 printed raw user IDs). See QA report, D-05.
 */
import * as React from 'react';
import { useQuery } from '@tanstack/react-query';
import { MessagesSquare, Pin, Send, ThumbsUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/input';
import { Badge, Label } from '@/components/ui/primitives';
import { EmptyState, ErrorState, LoadingRows, PageHeader, Section } from '@/components/shared/page';
import { api } from '@/lib/api/client';
import { useSession } from '@/lib/auth/session';
import { formatDateTime, formatRelative, humanize } from '@/lib/format';
import { keys, useAppMutation } from '@/lib/query';
import { cn } from '@/lib/utils';
import type { Channel, Post, PostComment } from '@/types/api';

const communityApi = {
  channels: async () => (await api.get<Channel[]>('/channels')).data,
  posts: async (channelId: string) => (await api.get<Post[]>(`/channels/${channelId}/posts`)).data,
  comments: async (postId: string) => (await api.get<PostComment[]>(`/posts/${postId}/comments`)).data,
  post: async (b: { channelId: string; body: string }) => (await api.post<Post>('/posts', b)).data,
  comment: async ({ postId, body }: { postId: string; body: string }) => (await api.post<PostComment>(`/posts/${postId}/comments`, { body })).data,
  like: async (postId: string) => (await api.put<Record<string, unknown>>(`/posts/${postId}/like`)).data,
};

function Author({ userId }: { userId: string }) {
  const session = useSession();
  return <span className="font-medium text-foreground">{userId === session?.userId ? 'You' : 'Neighbour'}</span>;
}

function Comments({ postId }: { postId: string }) {
  const [text, setText] = React.useState('');
  const comments = useQuery({ queryKey: keys.community.comments(postId), queryFn: () => communityApi.comments(postId) });
  const add = useAppMutation({
    mutationFn: communityApi.comment,
    error: 'Could not comment',
    invalidate: [keys.community.comments(postId)],
    onSuccess: () => setText(''),
  });
  return (
    <div className="mt-4 flex flex-col gap-3 border-t pt-4">
      {comments.isLoading ? (
        <LoadingRows rows={2} className="p-0" />
      ) : (
        (comments.data ?? []).map((c) => (
          <div key={c.id} className="text-[13px]">
            <p>
              <Author userId={c.authorUserId} /> <span className="text-xs text-muted-foreground">{formatRelative(c.createdAt)}</span>
            </p>
            <p className="mt-0.5 whitespace-pre-wrap text-subtle">{c.body}</p>
          </div>
        ))
      )}
      <form
        className="flex items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (text.trim()) add.mutate({ postId, body: text.trim() });
        }}
      >
        <Textarea rows={1} value={text} onChange={(e) => setText(e.target.value)} placeholder="Write a comment" aria-label="Write a comment" className="min-h-9" />
        <Button type="submit" size="icon" variant="secondary" disabled={!text.trim()} loading={add.isPending} aria-label="Post comment">
          {!add.isPending && <Send />}
        </Button>
      </form>
    </div>
  );
}

export function CommunityPage() {
  const channels = useQuery({ queryKey: keys.community.channels, queryFn: communityApi.channels });
  const [channelId, setChannelId] = React.useState('');
  const active = channelId || channels.data?.[0]?.id || ''; // default to the first channel (v1)
  const channel = channels.data?.find((c) => c.id === active);
  const posts = useQuery({ queryKey: keys.community.posts(active), queryFn: () => communityApi.posts(active), enabled: !!active });
  const [body, setBody] = React.useState('');
  const [openComments, setOpenComments] = React.useState<Record<string, boolean>>({});
  const create = useAppMutation({ mutationFn: communityApi.post, success: 'Posted', error: 'Could not post', invalidate: [keys.community.posts(active)], onSuccess: () => setBody('') });
  const like = useAppMutation({ mutationFn: communityApi.like, invalidate: [keys.community.posts(active)], error: 'Could not like the post' });
  const sorted = [...(posts.data ?? [])].sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.createdAt.localeCompare(a.createdAt));

  return (
    <>
      <PageHeader title="Community" description="Notices from the committee and conversations with neighbours." />
      {channels.error ? (
        <Section>
          <ErrorState error={channels.error} onRetry={channels.refetch} />
        </Section>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
          <nav aria-label="Channels" className="flex flex-row gap-1 overflow-x-auto lg:flex-col">
            {channels.isLoading && <LoadingRows rows={3} className="p-0" />}
            {(channels.data ?? []).map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setChannelId(c.id)}
                aria-current={c.id === active ? 'true' : undefined}
                className={cn(
                  'flex shrink-0 flex-col rounded-md px-3 py-2 text-left transition-colors',
                  c.id === active ? 'bg-selected shadow-[inset_0_0_0_1px_var(--border)]' : 'hover:bg-hover',
                )}
              >
                <span className="text-sm font-medium"># {c.name}</span>
                <span className="text-xs text-muted-foreground">{humanize(c.type)}</span>
              </button>
            ))}
          </nav>

          <div className="flex min-w-0 flex-col gap-4">
            {!channel && !channels.isLoading ? (
              <Section>
                <EmptyState icon={MessagesSquare} title="No channels yet" description="The society office creates channels for announcements and discussion." />
              </Section>
            ) : (
              <>
                <Section>
                  <form
                    className="flex flex-col gap-3"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (active && body.trim()) create.mutate({ channelId: active, body: body.trim() });
                    }}
                  >
                    <Label htmlFor="post-body">Post to # {channel?.name}</Label>
                    {channel?.description && <p className="-mt-2 text-xs text-muted-foreground">{channel.description}</p>}
                    <Textarea id="post-body" rows={3} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Share something with your neighbours" />
                    <Button type="submit" className="self-end" disabled={!body.trim() || !active} loading={create.isPending}>
                      Post
                    </Button>
                  </form>
                </Section>
                {posts.isLoading ? (
                  <Section>
                    <LoadingRows rows={4} />
                  </Section>
                ) : sorted.length === 0 ? (
                  <Section>
                    <EmptyState icon={MessagesSquare} title="No posts in this channel yet" />
                  </Section>
                ) : (
                  sorted.map((p) => (
                    <Section key={p.id}>
                      <div className="flex items-center gap-2 text-[13px]">
                        <Author userId={p.authorUserId} />
                        <span className="text-xs text-muted-foreground" title={formatDateTime(p.createdAt)}>
                          {formatRelative(p.createdAt)}
                        </span>
                        {p.pinned && (
                          <Badge tone="info" className="ml-auto">
                            <Pin className="size-3" strokeWidth={1.5} /> Pinned
                          </Badge>
                        )}
                      </div>
                      <p className="mt-2 text-sm whitespace-pre-wrap">{p.body}</p>
                      <div className="mt-3 flex gap-1">
                        <Button variant="ghost" size="sm" onClick={() => like.mutate(p.id)}>
                          <ThumbsUp strokeWidth={1.5} /> Like
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => setOpenComments((o) => ({ ...o, [p.id]: !o[p.id] }))} aria-expanded={!!openComments[p.id]}>
                          Comments
                        </Button>
                      </div>
                      {openComments[p.id] && <Comments postId={p.id} />}
                    </Section>
                  ))
                )}
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
