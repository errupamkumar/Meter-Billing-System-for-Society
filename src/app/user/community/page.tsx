'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { MessagesSquare, Loader2, ThumbsUp, Send, Pin } from 'lucide-react';
import { formatDistanceToNow, parseISO, isValid } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import type { Channel, Post, PostComment } from '@/types/modules';

const ago = (s?: string | null) => {
  if (!s) return '';
  const d = parseISO(s);
  return isValid(d) ? formatDistanceToNow(d, { addSuffix: true }) : '';
};

function Comments({ postId }: { postId: string }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [text, setText] = useState('');

  const { data: comments = [], isLoading } = useQuery<PostComment[]>({
    queryKey: ['comments', postId],
    queryFn: async () => (await api.get<PostComment[]>(`/posts/${postId}/comments`)).data,
  });

  const addComment = useMutation({
    mutationFn: async () => (await api.post(`/posts/${postId}/comments`, { body: text })).data,
    onSuccess: () => {
      setText('');
      queryClient.invalidateQueries({ queryKey: ['comments', postId] });
    },
    onError: (e: any) => toast({ title: 'Could not comment', description: e?.response?.data?.message ?? e.message, variant: 'destructive' }),
  });

  return (
    <div className="mt-3 space-y-2 border-t pt-3">
      {isLoading ? (
        <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
      ) : (
        comments.map((c) => (
          <div key={c.id} className="text-sm">
            <span className="font-medium">{c.authorUserId}</span>{' '}
            <span className="text-muted-foreground text-xs">{ago(c.createdAt)}</span>
            <p>{c.body}</p>
          </div>
        ))
      )}
      <div className="flex gap-2">
        <Textarea rows={1} value={text} onChange={(e) => setText(e.target.value)} placeholder="Write a comment…" />
        <Button size="sm" disabled={!text || addComment.isPending} onClick={() => addComment.mutate()}>
          <Send className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

export default function UserCommunityPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [channelId, setChannelId] = useState('');
  const [body, setBody] = useState('');
  const [openComments, setOpenComments] = useState<Record<string, boolean>>({});

  const { data: channels = [], isLoading: loadingChannels } = useQuery<Channel[]>({
    queryKey: ['channels'],
    queryFn: async () => (await api.get<Channel[]>('/channels')).data,
  });

  // Default to the first channel once loaded.
  const activeChannel = channelId || channels[0]?.id || '';

  const { data: posts = [], isLoading: loadingPosts } = useQuery<Post[]>({
    queryKey: ['posts', activeChannel],
    queryFn: async () => (await api.get<Post[]>(`/channels/${activeChannel}/posts`)).data,
    enabled: !!activeChannel,
  });

  const createPost = useMutation({
    mutationFn: async () => (await api.post('/posts', { channelId: activeChannel, body })).data,
    onSuccess: () => {
      setBody('');
      queryClient.invalidateQueries({ queryKey: ['posts', activeChannel] });
    },
    onError: (e: any) => toast({ title: 'Could not post', description: e?.response?.data?.message ?? e.message, variant: 'destructive' }),
  });

  const like = useMutation({
    mutationFn: async (postId: string) => (await api.put(`/posts/${postId}/like`)).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['posts', activeChannel] }),
  });

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold flex items-center gap-2">
        <MessagesSquare className="h-7 w-7" /> Community
      </h1>
      <p className="text-muted-foreground">Society announcements and discussions.</p>

      <div className="flex items-center gap-3">
        <span className="text-sm font-medium">Channel:</span>
        <Select value={activeChannel} onValueChange={setChannelId}>
          <SelectTrigger className="w-64"><SelectValue placeholder={loadingChannels ? 'Loading…' : 'Select a channel'} /></SelectTrigger>
          <SelectContent>
            {channels.map((c) => (
              <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        {channels.find((c) => c.id === activeChannel)?.type && (
          <Badge variant="outline">{channels.find((c) => c.id === activeChannel)?.type}</Badge>
        )}
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">Share something</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="Post to the channel…" />
          <Button disabled={!activeChannel || !body || createPost.isPending} onClick={() => createPost.mutate()}>
            {createPost.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Post
          </Button>
        </CardContent>
      </Card>

      {loadingPosts ? (
        <div className="flex justify-center p-8"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>
      ) : posts.length === 0 ? (
        <Card><CardContent className="p-8 text-center text-muted-foreground">No posts in this channel yet.</CardContent></Card>
      ) : (
        posts.map((p) => (
          <Card key={p.id}>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-2">
                {p.pinned && <Pin className="h-3 w-3" />}
                <span className="font-medium text-foreground">{p.authorUserId}</span>
                <span>{ago(p.createdAt)}</span>
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="whitespace-pre-wrap">{p.body}</p>
              <div className="mt-3 flex gap-2">
                <Button variant="ghost" size="sm" onClick={() => like.mutate(p.id)}>
                  <ThumbsUp className="h-4 w-4 mr-1" /> Like
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setOpenComments((o) => ({ ...o, [p.id]: !o[p.id] }))}>
                  Comments
                </Button>
              </div>
              {openComments[p.id] && <Comments postId={p.id} />}
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}
