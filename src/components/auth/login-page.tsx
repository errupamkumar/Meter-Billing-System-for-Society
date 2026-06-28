// @ts-nocheck
'use client';

import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { useRouter } from 'next/navigation';
import { Gauge, LogIn, Loader2, KeyRound, Mail } from 'lucide-react';
import Image from 'next/image'; // Import next/image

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
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import Link from 'next/link';
import { useToast } from '@/hooks/use-toast';
import { api } from '@/lib/api';

const loginSchema = z.object({
  email: z.string().email({ message: 'Invalid email address.' }),
  password: z.string().min(1, { message: 'Password is required.' }),
  rememberMe: z.boolean().optional().default(false),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export function LoginPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = React.useState(false);

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
      rememberMe: false,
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
        const userRole = userData.role?.toLowerCase(); // Ensure lowercase for comparison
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
            router.push('/'); // Fallback redirect
        }
      } else {
         // Handle cases where backend returns 200 but no token (e.g., validation errors not caught by 4xx)
         toast({
          title: 'Login Failed',
          description: response.data.message || 'An issue occurred during login.',
          variant: 'destructive',
        });
      }
    } catch (error: any) {
      // Use warn (not error) so an expected failed login (e.g. wrong password) isn't promoted to
      // the Next.js unhandled-error overlay — the user is already told via the toast below.
      let errorMessage = 'An unexpected error occurred. Please try again.';
      if (error.response) {
        console.warn("[Login] failed:", error.response.status, error.response.data);
        if (error.response.status === 401 || error.response.status === 403) { // Handle 401 Unauthorized and 403 Forbidden
          errorMessage = 'Invalid email or password.';
        } else if (error.response.data?.message) {
            errorMessage = error.response.data.message;
        } else if (typeof error.response.data === 'string' && error.response.data.includes("Bad credentials")) {
             errorMessage = 'Invalid email or password.'; // Handle Spring Security's default message
        }
      } else if (error.request) {
        errorMessage = 'Could not connect to the server. Please check your network connection and ensure the backend is running.';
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
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-background to-secondary/50 p-4">
      <div className="flex w-full max-w-4xl overflow-hidden rounded-lg bg-card shadow-xl">
        {/* Left Column */}
        <div className="md:flex flex-col justify-between w-1/2 bg-primary/90 text-primary-foreground p-8 lg:p-12 relative">
           {/* Decorative background elements (optional) */}
           <div className="absolute inset-0 opacity-10 bg-[linear-gradient(45deg,rgba(255,255,255,0.1)_25%,transparent_25%,transparent_50%,rgba(255,255,255,0.1)_50%,rgba(255,255,255,0.1)_75%,transparent_75%,transparent)] bg-[size:50px_50px]"></div>

           <div className="relative z-10">
              <div className="flex items-center gap-3 mb-4">
                 {/* SRM Logo */}
                 <Image
                    src="https://assets.zyrosite.com/cdn-cgi/image/format=auto,w=412,fit=crop,q=95/dOq7o9ZveWIBEK2k/logo-3-mk3ybPO4GgU4n42Q.png"
                    alt="SRM ECO Tech Logo"
                    width={60} // Adjust width as needed
                    height={60} // Adjust height as needed
                    className="rounded-sm" // Optional: add styling
                    priority // Add priority if it's above the fold
                 />
                 {/* Removed SRM Name as requested */}
              </div>
              <p className="text-lg mt-4 opacity-80">
                 SRM ECO Tech provides innovative solutions for sustainable resource management, helping businesses and communities thrive responsibly.
              </p>
           </div>
           <div className="relative z-10 mt-auto">
               {/* "Get Started" button (can be decorative or link elsewhere) */}
               {/* <Button variant="secondary" className="w-full">Get Started</Button> */}
               <p className="text-xs opacity-60 mt-4 text-center">© {new Date().getFullYear()} SRM ECO Tech</p>
           </div>
        </div>

        {/* Right Column - Login Form */}
        <div className="w-full md:w-1/2 p-8 lg:p-12 bg-card text-card-foreground">
           {/* MeterMaestro Icon and Name */}
           <div className="flex items-center justify-center gap-2 mb-6">
                <Gauge className="h-8 w-8 text-primary" />
                <span className="text-2xl font-semibold text-primary">MeterMaestro</span>
           </div>
           {/* Removed h1 "Log in" */}
           <p className="text-muted-foreground mb-6 text-center">
             Enter your details below to access your account.
           </p>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    {/* <FormLabel>Email</FormLabel> */}
                    <FormControl>
                      <div className="relative">
                          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input placeholder="Email Address" {...field} type="email" className="pl-10 rounded-md" />
                      </div>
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
                    {/* <FormLabel>Password</FormLabel> */}
                    <FormControl>
                      <div className="relative">
                         <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                         <Input type="password" placeholder="Password" {...field} className="pl-10 rounded-md" />
                       </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

               <div className="flex items-center justify-between">
                 <FormField
                    control={form.control}
                    name="rememberMe"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-start space-x-2 space-y-0">
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                            id="rememberMe"
                          />
                        </FormControl>
                        <Label htmlFor="rememberMe" className="text-sm font-normal text-muted-foreground cursor-pointer">
                          Remember me
                        </Label>
                      </FormItem>
                    )}
                  />
                 <Link href="#" className="text-sm text-primary hover:underline">
                   Forgot Password?
                 </Link>
                 {/* TODO: Implement Forgot Password link */}
               </div>


              <Button type="submit" className="w-full rounded-md" disabled={isLoading}>
                {isLoading ? (
                  <div className="flex items-center justify-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Logging in...</span>
                  </div>
                ) : (
                   <div className="flex items-center justify-center gap-2">
                     <LogIn className="h-4 w-4" />
                     <span>Login</span>
                   </div>
                )}
              </Button>

               <div className="text-center text-sm text-muted-foreground">
                 Don't have an account?{' '}
                 <Link href="#" className="font-semibold text-primary hover:underline">
                   Register
                 </Link>
                 {/* TODO: Implement Register link */}
               </div>

               <p className="text-center text-xs text-muted-foreground pt-4">
                 Demo (pw: <span className="font-medium">password</span>) —
                 Society A: admin@soca.com · staff@soca.com · res1@soca.com ·
                 Society B: admin@socb.com · res1@socb.com ·
                 Platform: super@platform.com
               </p>

            </form>
          </Form>
        </div>
      </div>
    </div>
  );
}
