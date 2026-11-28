'use client';

import * as React from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { TooltipProvider } from '@/components/ui/menu';
import { makeQueryClient } from '@/lib/query';

export function Providers({ children }: { children: React.ReactNode }) {
  const [client] = React.useState(makeQueryClient);
  return (
    <QueryClientProvider client={client}>
      <TooltipProvider delayDuration={300}>{children}</TooltipProvider>
      <Toaster
        position="bottom-right"
        // Phones: sit above the bottom tab bar (56px + safe area) instead of covering it.
        mobileOffset={{ bottom: 'calc(64px + env(safe-area-inset-bottom))' }}
        closeButton
        toastOptions={{
          classNames: {
            toast: '!rounded-lg !border !border-[var(--border)] !bg-card !text-foreground !shadow-float !font-sans',
            description: '!text-subtle',
          },
        }}
      />
    </QueryClientProvider>
  );
}
