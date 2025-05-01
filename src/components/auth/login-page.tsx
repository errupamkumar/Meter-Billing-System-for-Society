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

const loginSchema = z.object({
  email: z.string().email({ message: 'Invalid email address.' }),
  password: z.string().min(1, { message: 'Password is required.' }),
  role: z.enum(['admin', 'staff', 'user'], {
    required_error: 'Please select a role.',
  }),
});

type LoginFormValues = z.infer<typeof loginSchema>;

// Mock user database
const mockUsers = [
  { email: 'admin@example.com', password: 'password', role: 'admin' },
  { email: 'staff@example.com', password: 'password', role: 'staff' },
  { email: 'user@example.com', password: 'password', role: 'user' },
];

// Mock authentication function (replace with actual authentication logic)
const authenticateUser = async (values: LoginFormValues): Promise<boolean> => {
  console.log('Authenticating user:', values);
  // Simulate API call
  await new Promise((resolve) => setTimeout(resolve, 1000));

  // Find user by email and role
  const foundUser = mockUsers.find(
    (user) => user.email === values.email && user.role === values.role
  );

  // Check if user exists and password matches
  if (foundUser && foundUser.password === values.password) {
    return true;
  }

  return false;
};

export function LoginPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = React.useState(false);

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
      role: undefined,
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setIsLoading(true);
    try {
      const isAuthenticated = await authenticateUser(values);
      if (isAuthenticated) {
        toast({
          title: 'Login Successful',
          description: `Redirecting to ${values.role} dashboard...`,
        });
        // Redirect based on role
        switch (values.role) {
          case 'admin':
            router.push('/admin/dashboard');
            break;
          case 'staff':
            router.push('/staff/dashboard');
            break;
          case 'user':
            router.push('/user/dashboard');
            break;
          default:
            router.push('/'); // Fallback
        }
      } else {
        toast({
          title: 'Login Failed',
          description: 'Invalid email, password, or role combination.',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Login error:', error);
      toast({
        title: 'Login Error',
        description: 'An unexpected error occurred. Please try again.',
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
            Access your electric meter readings and billing information. Use 'password' for all roles.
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
                      <Input placeholder="admin/staff/user@example.com" {...field} />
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
              <FormField
                control={form.control}
                name="role"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Role</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      value={field.value || ''} // Ensure value is controlled
                      disabled={isLoading}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select your role" />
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
                        <SelectItem value="user">
                          <div className="flex items-center gap-2">
                            <Gauge className="h-4 w-4 text-muted-foreground" />
                            Resident
                          </div>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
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
