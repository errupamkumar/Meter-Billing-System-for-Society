import { toast } from 'sonner';

/**
 * App-wide toast facade. Features call `notify.*` instead of a toast library directly, so the
 * implementation (currently Sonner) can change without touching feature code.
 */
export const notify = {
  success: (title: string, description?: string) => toast.success(title, { description }),
  error: (title: string, description?: string) => toast.error(title, { description }),
  info: (title: string, description?: string) => toast(title, { description }),
};
