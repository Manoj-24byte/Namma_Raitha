
'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useLanguage } from '@/context/language-context';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';
import { Skeleton } from './ui/skeleton';

const adminLoginSchema = z.object({
  email: z.string().email("Please enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

const ADMIN_EMAIL = 'admin@nammaraitha.com';
const ADMIN_PASSWORD = 'admin123';

export function AuthForm() {
  const { getUiText } = useLanguage();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const T = getUiText();
  
  const form = useForm({
    resolver: zodResolver(adminLoginSchema),
    defaultValues: {
        email: '',
        password: '',
    },
  });

  const handleAuthSubmit = async (data: z.infer<typeof adminLoginSchema>) => {
    setIsSubmitting(true);
    
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 500));

    if (data.email === ADMIN_EMAIL && data.password === ADMIN_PASSWORD) {
        const adminUser = {
            email: ADMIN_EMAIL,
            role: 'admin',
            name: 'Admin'
        };
        localStorage.setItem('loggedInUser', JSON.stringify(adminUser));
        toast({
            title: "Login Successful!",
            description: "Redirecting to the admin dashboard...",
        });
        window.location.href = `/admin/dashboard`;
    } else {
        toast({
            variant: 'destructive',
            title: 'Login Failed',
            description: 'Invalid email or password. Please try again.',
        });
    }

    setIsSubmitting(false);
  };
  
  if (!isMounted) {
    return (
        <Card className="bg-transparent border-0 shadow-none">
            <CardHeader className="text-center p-0 mb-4">
                 <Skeleton className="h-8 w-3/4 mx-auto" />
            </CardHeader>
            <CardContent className="p-0 space-y-4">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-20 w-full" />
                <Skeleton className="h-10 w-full" />
            </CardContent>
        </Card>
    )
  }

  return (
    <Card className="bg-transparent border-0 shadow-none">
      <CardHeader className="text-center p-0 mb-4">
        <CardTitle className="text-3xl font-bold text-card-foreground">Admin Login</CardTitle>
        <CardDescription>Enter your credentials to access the dashboard.</CardDescription>
      </CardHeader>
      <CardContent className="p-0">
        <Form {...form}>
            <form onSubmit={form.handleSubmit(handleAuthSubmit)} className="space-y-4 pt-4">
                <FormField control={form.control} name="email" render={({ field }) => (
                    <FormItem>
                        <FormLabel>Email</FormLabel>
                        <FormControl><Input type="email" {...field} /></FormControl>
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
                
                <Button type="submit" className="w-full mt-4" disabled={isSubmitting}>
                    {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {isSubmitting ? "Logging in..." : "Login"}
                </Button>
            </form>
        </Form>
      </CardContent>
    </Card>
  );
}
