'use client';

import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { useRouter } from 'next/navigation';
import { Gauge, User, Settings, LogIn, Loader2 } from 'lucide-react';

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
import { api } from '@/lib/api';

const loginSchema = z.object({
  email: z.string().email({ message: 'Invalid email address.' }),
  password: z.string().min(1, { message: 'Password is required.' }),
});

type LoginFormValues = z.infer<typeof loginSchema>;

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
      const response = await api.post('/auth/login', {
        email: values.email,
        password: values.password,
      });

      if (response.status === 200 && response.data.token) {
        const userData = response.data;
        const userRole = userData.role;
        const token = userData.token;

        // --- Store the token ---
        localStorage.setItem('authToken', token);
        // --- --- --- --- --- ---

        toast({
          title: 'Login Successful',
          description: `Welcome, ${userData.name}! Redirecting...`,
        });

        // Redirect based on the role confirmed by the backend
        switch (userRole) {
          case 'admin':
            router.push('/admin/dashboard');
            break;
          case 'staff':
            router.push('/staff/dashboard');
            break;
          case 'resident':
            router.push('/user/dashboard');
            break;
          default:
            console.warn("Unknown role received from backend:", userRole);
            router.push('/');
        }
      } else {
         toast({
          title: 'Login Failed',
          description: response.data.message || 'Invalid email or password.',
          variant: 'destructive',
        });
      }
    } catch (error: any) {
      console.error('Login error:', error);
      let errorMessage = 'An unexpected error occurred. Please try again.';
      if (error.response) {
        console.error("Error response data:", error.response.data);
        console.error("Error response status:", error.response.status);
        if (error.response.status === 401) {
          errorMessage = 'Invalid email or password.';
        } else if (error.response.data?.message) {
            errorMessage = error.response.data.message;
        } else if (typeof error.response.data === 'string' && error.response.data.includes("Bad credentials")) {
             errorMessage = 'Invalid email or password.'; // Handle Spring Security's default message
        }
      } else if (error.request) {
        errorMessage = 'Could not connect to the server. Please check your network.';
      } else {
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
                      <Input placeholder="admin@example.com" {...field} type="email" />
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
                      <Input type="password" placeholder="password" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormItem>
                 <FormLabel>Role (Informational)</FormLabel>
                 <Select
                   value={selectedRole}
                   onValueChange={setSelectedRole}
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
                     <SelectItem value="resident">
                       <div className="flex items-center gap-2">
                         <Gauge className="h-4 w-4 text-muted-foreground" />
                         Resident
                       </div>
                     </SelectItem>
                   </SelectContent>
                 </Select>
               </FormItem>

              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? (
                  <div className="flex items-center justify-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Logging in...</span>
                  </div>
                ) : (
                   <div className="flex items-center justify-center gap-2">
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
             Example logins: admin@example.com, staff@example.com, user@example.com (password: password)
          </p>
        </CardFooter>
      </Card>
    </div>
  );
}
