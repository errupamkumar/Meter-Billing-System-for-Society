
'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription, // Added missing import
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Loader2 } from 'lucide-react';
import { toast } from '@/hooks/use-toast';

const salesforceConfigSchema = z.object({
  apiKey: z.string().min(10, { message: "API Key must be at least 10 characters." }),
  apiSecret: z.string().min(10, { message: "API Secret must be at least 10 characters." }),
  instanceUrl: z.string().url({ message: "Please enter a valid Salesforce instance URL (e.g., https://yourdomain.my.salesforce.com)." }),
});

export type SalesforceConfigData = z.infer<typeof salesforceConfigSchema>;

interface SalesforceConfigModalProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  initialConfig: SalesforceConfigData | null;
  onSave: (data: SalesforceConfigData) => void;
}

export function SalesforceConfigModal({
  isOpen,
  onOpenChange,
  initialConfig,
  onSave,
}: SalesforceConfigModalProps) {
  const [isSaving, setIsSaving] = useState(false);

  const form = useForm<SalesforceConfigData>({
    resolver: zodResolver(salesforceConfigSchema),
    defaultValues: initialConfig || {
      apiKey: '',
      apiSecret: '',
      instanceUrl: '',
    },
  });

  useEffect(() => {
    if (isOpen) { // Reset form when modal opens and initialConfig changes
        if (initialConfig) {
          form.reset(initialConfig);
        } else {
          form.reset({ apiKey: '', apiSecret: '', instanceUrl: '' });
        }
    }
  }, [initialConfig, form, isOpen]);

  const onSubmit = async (values: SalesforceConfigData) => {
    setIsSaving(true);
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1000));
    onSave(values);
    setIsSaving(false);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Configure Salesforce CRM</DialogTitle>
          <DialogDescription>
            Enter your Salesforce API credentials and instance URL to connect.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
            <FormField
              control={form.control}
              name="apiKey"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>API Key</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter your Salesforce API Key" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="apiSecret"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>API Secret</FormLabel>
                  <FormControl>
                    <Input type="password" placeholder="Enter your Salesforce API Secret" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="instanceUrl"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Instance URL</FormLabel>
                  <FormControl>
                    <Input placeholder="https://yourdomain.my.salesforce.com" {...field} />
                  </FormControl>
                  <FormDescription>
                    This is your Salesforce domain URL.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSaving}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save Configuration
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
