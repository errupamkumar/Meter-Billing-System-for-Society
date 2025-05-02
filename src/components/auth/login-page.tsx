'use client';

import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { useRouter } from 'next/navigation';
import { Gauge, User, Settings, LogIn, Loader2 } from 'lucide-react'; // Added Loader2

import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { api } from '@/lib/api'; // Import the api instance

const loginSchema = z.object({
  email: z.string().email({ message: 'Invalid email address.' }),
  password: z.string().min(1, { message: 'Password is required.' }),
  // Role selection is now primarily for UI feedback, actual role comes from backend
});

type LoginFormValues = z.infer<typeof loginSchema>;

// Mock authentication function is replaced by API call

export function LoginPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = React.useState(false);
  const [selectedRole, setSelectedRole] = React.useState<string | undefined>(undefined);

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setIsLoading(true);
    try {
      // Call the backend API for authentication
      const response = await api.post('/auth/login', {
        email: values.email,
        password: values.password,
        // We don't necessarily need to send the role anymore,
        // the backend determines it based on credentials.
      });

      if (response.status === 200) {
        const userData = response.data;
        const userRole = userData.role; // Role confirmed by backend

        toast({
          title: 'Login Successful',
          description: `Welcome, ${userData.name}! Redirecting to ${userRole} dashboard...`,
        });

        // TODO: Store authentication token/session info securely (e.g., in context, localStorage)

        // Redirect based on the role confirmed by the backend
        switch (userRole) {
          case 'admin':
            router.push('/admin/dashboard');
            break;
          case 'staff':
            router.push('/staff/dashboard');
            break;
          case 'resident': // Match backend role name
            router.push('/user/dashboard');
            break;
          default:
            console.warn("Unknown role received from backend:", userRole);
            router.push('/'); // Fallback
        }
      } else {
        // Handle non-200 responses that aren't errors (less likely with Axios)
         toast({
          title: 'Login Failed',
          description: 'Invalid email or password.', // Generic message for security
          variant: 'destructive',
        });
      }
    } catch (error: any) {
      console.error('Login error:', error);
      let errorMessage = 'An unexpected error occurred. Please try again.';
      if (error.response) {
        // The request was made and the server responded with a status code
        // that falls out of the range of 2xx
        console.error("Error response data:", error.response.data);
        console.error("Error response status:", error.response.status);
        if (error.response.status === 401) {
          errorMessage = 'Invalid email or password.'; // Unauthorized
        } else if (error.response.data?.message) {
            errorMessage = error.response.data.message;
        }
      } else if (error.request) {
        // The request was made but no response was received
        errorMessage = 'Could not connect to the server. Please check your network.';
      } else {
        // Something happened in setting up the request that triggered an Error
        errorMessage = error.message || errorMessage;
      }
      toast({
        title: 'Login Failed',
        description: errorMessage,
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-background to-secondary p-4">
      <Card className="w-full max-w-md shadow-xl">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Gauge className="h-8 w-8" />
          </div>
          <CardTitle className="text-3xl font-bold">MeterMaestro</CardTitle>
          <CardDescription>
             Access your electric meter readings and billing information.
             {/* Example credentials can be removed or updated */}
             {/* Use 'password' for all roles. */}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input placeholder="your.email@example.com" {...field} type="email" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Password</FormLabel>
                    <FormControl>
                      <Input type="password" placeholder="••••••••" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              {/* Role selector can be kept for user convenience or removed */}
              <FormItem>
                 <FormLabel>Role (Informational)</FormLabel>
                 <Select
                   value={selectedRole}
                   onValueChange={setSelectedRole} // Update local state
                   disabled={isLoading}
                 >
                   <FormControl>
                     <SelectTrigger>
                       <SelectValue placeholder="Select role (optional)" />
                     </SelectTrigger>
                   </FormControl>
                   <SelectContent>
                     <SelectItem value="admin">
                       <div className="flex items-center gap-2">
                         <Settings className="h-4 w-4 text-muted-foreground" />
                         Admin
                       </div>
                     </SelectItem>
                     <SelectItem value="staff">
                       <div className="flex items-center gap-2">
                         <User className="h-4 w-4 text-muted-foreground" />
                         Staff
                       </div>
                     </SelectItem>
                     <SelectItem value="resident"> {/* Changed value to match backend */}
                       <div className="flex items-center gap-2">
                         <Gauge className="h-4 w-4 text-muted-foreground" />
                         Resident
                       </div>
                     </SelectItem>
                   </SelectContent>
                 </Select>
                 {/* <FormMessage /> No direct validation needed */}
               </FormItem>

              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? (
                  <div className="flex items-center justify-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" /> {/* Use Loader2 */}
                    <span>Logging in...</span>
                  </div>
                ) : (
                   <div className="flex items-center justify-center gap-2"> {/* Center content */}
                     <LogIn />
                     <span>Login</span>
                   </div>
                )}
              </Button>
            </form>
          </Form>
        </CardContent>
        <CardFooter className="text-center text-sm text-muted-foreground">
          <p>
            Need help? Contact support.
          </p>
        </CardFooter>
      </Card>
    </div>
  );
}
