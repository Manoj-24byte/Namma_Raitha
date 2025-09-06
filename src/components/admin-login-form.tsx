
'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Shield } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { useAuth } from '@/context/auth-context';

const adminLoginSchema = z.object({
  email: z.string().email("Please enter a valid email."),
  password: z.string().min(1, "Password is required."),
});

const ADMIN_EMAIL = 'admin@nammaraitha.com';
const ADMIN_PASSWORD = 'admin123';

export function AdminLoginForm() {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();
  const { user, loading, adminLogin } = useAuth();
  
  useEffect(() => {
    if (user && user.role === 'admin') {
      router.replace('/admin/dashboard');
    }
  }, [user, router]);

  const form = useForm({
    resolver: zodResolver(adminLoginSchema),
    defaultValues: {
      email: '',
      password: '',
    }
  });

  const handleAdminLogin = (data: z.infer<typeof adminLoginSchema>) => {
    setIsSubmitting(true);
    
    // Simulate network delay
    setTimeout(() => {
        if (data.email === ADMIN_EMAIL && data.password === ADMIN_PASSWORD) {
            adminLogin();
            toast({ title: "Admin Login Successful!", description: "Redirecting to dashboard..." });
            router.push('/admin/dashboard');
        } else {
            toast({ variant: 'destructive', title: "Login Failed", description: "Invalid admin credentials." });
        }
        setIsSubmitting(false);
    }, 1000);
  }

  return (
    <Card className="border-0 shadow-none">
        <CardHeader className="text-center p-0 mb-6">
            <div className="mx-auto bg-primary text-primary-foreground p-3 rounded-full mb-4">
                <Shield className="h-8 w-8" />
            </div>
            <CardTitle className="text-2xl font-bold">Admin Portal</CardTitle>
            <CardDescription>
                Please enter your admin credentials to continue.
            </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
            <Form {...form}>
                <form onSubmit={form.handleSubmit(handleAdminLogin)} className="space-y-4">
                    <FormField control={form.control} name="email" render={({ field }) => (
                        <FormItem>
                            <FormLabel>Email</FormLabel>
                            <FormControl><Input type="email" {...field} placeholder="admin@example.com" /></FormControl>
                            <FormMessage />
                        </FormItem>
                    )} />
                    <FormField control={form.control} name="password" render={({ field }) => (
                        <FormItem>
                            <FormLabel>Password</FormLabel>
                            <FormControl><Input type="password" {...field} /></FormControl>
                            <FormMessage />
                        </FormItem>
                    )} />
                    
                    <Button type="submit" className="w-full mt-4" disabled={isSubmitting || loading}>
                        {(isSubmitting || loading) && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Login
                    </Button>
                </form>
            </Form>
        </CardContent>
    </Card>
  );
}
