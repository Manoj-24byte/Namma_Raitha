
'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useLanguage } from '@/context/language-context';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';
import { Skeleton } from './ui/skeleton';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/auth-context';
import { addUser, findUserByAadhaar, findUserByEmail, findUserByPhone } from '@/lib/users-db';
import { auth } from '@/lib/firebase';
import { createUserWithEmailAndPassword, sendPasswordResetEmail, signInWithEmailAndPassword } from 'firebase/auth';


const farmerRegisterSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters."),
  aadhaarNumber: z.string().length(12, "Aadhaar must be 12 digits."),
  phoneNumber: z.string().min(10, "A valid phone number is required.").refine(val => val.length > 0 && /^\d{10}$/.test(val), { message: "Phone number must be 10 digits." }),
  address: z.string().min(3, "Address is required."),
  city: z.string().min(2, "City is required."),
  state: z.string().min(2, "State is required."),
  pincode: z.string().length(6, "Pincode must be 6 digits."),
  landSizeAcres: z.coerce.number().min(0.1, "Land size must be positive."),
});

const companyRegisterSchema = z.object({
  companyName: z.string().min(2, "Company name is required."),
  email: z.string().email("Please enter a valid email."),
  password: z.string().min(6, "Password must be at least 6 characters."),
  confirmPassword: z.string(),
}).refine(data => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],
});

const farmerLoginSchema = z.object({
  phoneNumber: z.string().min(10, "A valid phone number is required.").refine(val => val.length > 0 && /^\d{10}$/.test(val), { message: "Phone number must be 10 digits." }),
});

const companyLoginSchema = z.object({
  email: z.string().email("Please enter a valid email."),
  password: z.string().min(1, "Password is required."),
});

type FarmerLoginData = z.infer<typeof farmerLoginSchema>;
type CompanyLoginData = z.infer<typeof companyLoginSchema>;
type FarmerRegisterData = z.infer<typeof farmerRegisterSchema>;
type CompanyRegisterData = z.infer<typeof companyRegisterSchema>;


const FarmerLoginForm = ({ onSubmit, isSubmitting, T }) => {
    const form = useForm<FarmerLoginData>({
        resolver: zodResolver(farmerLoginSchema),
        defaultValues: { phoneNumber: '' },
    });
    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4">
                <FormField control={form.control} name="phoneNumber" render={({ field }) => (
                    <FormItem><FormLabel>{T.phone}</FormLabel><FormControl><Input type="tel" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <Button type="submit" className="w-full mt-4" disabled={isSubmitting}>
                    {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : T.login}
                </Button>
            </form>
        </Form>
    );
};

const CompanyLoginForm = ({ onSubmit, isSubmitting, T }) => {
    const { toast } = useToast();
    const form = useForm<CompanyLoginData>({
        resolver: zodResolver(companyLoginSchema),
        defaultValues: { email: '', password: '' },
    });
    
    const handleForgotPassword = async () => {
        const email = form.getValues("email");
        if (!email) {
            toast({
                variant: 'destructive',
                title: "Email Required",
                description: "Please enter your email address to reset your password.",
            });
            return;
        }
        try {
            await sendPasswordResetEmail(auth, email);
            toast({
                title: "Password Reset Email Sent",
                description: `If an account exists for ${email}, a password reset link has been sent. Please check your inbox and spam folder.`,
            });
        } catch (error: any) {
            let errorMessage = "Could not send password reset email. Please try again.";
            if (error.code === 'auth/user-not-found') {
                errorMessage = "No account found with this email address. Please check for typos.";
            }
             toast({
                variant: 'destructive',
                title: "Password Reset Failed",
                description: errorMessage,
            });
        }
    }

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4">
                <FormField control={form.control} name="email" render={({ field }) => (
                    <FormItem><FormLabel>{T.email}</FormLabel><FormControl><Input type="email" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="password" render={({ field }) => (
                    <FormItem>
                        <div className="flex justify-between items-center">
                            <FormLabel>Password</FormLabel>
                            <Button type="button" variant="link" className="h-auto p-0 text-xs" onClick={handleForgotPassword}>
                                Forgot password?
                            </Button>
                        </div>
                        <FormControl><Input type="password" {...field} /></FormControl>
                        <FormMessage />
                    </FormItem>
                )} />
                <Button type="submit" className="w-full mt-4" disabled={isSubmitting}>
                    {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {T.login}
                </Button>
            </form>
        </Form>
    );
};

const CompanyRegisterForm = ({ onSubmit, isSubmitting, T }) => {
    const form = useForm<CompanyRegisterData>({
        resolver: zodResolver(companyRegisterSchema),
        defaultValues: { companyName: '', email: '', password: '', confirmPassword: '' },
    });
    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4">
                <FormField control={form.control} name="companyName" render={({ field }) => (
                    <FormItem><FormLabel>{T.companyName}</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="email" render={({ field }) => (
                    <FormItem><FormLabel>{T.email}</FormLabel><FormControl><Input type="email" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="password" render={({ field }) => (
                    <FormItem><FormLabel>Password</FormLabel><FormControl><Input type="password" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="confirmPassword" render={({ field }) => (
                    <FormItem><FormLabel>Confirm Password</FormLabel><FormControl><Input type="password" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <Button type="submit" className="w-full mt-4" disabled={isSubmitting}>
                    {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {T.register}
                </Button>
            </form>
        </Form>
    );
};

const FarmerRegisterForm = ({ onSubmit, isSubmitting, T }) => {
    const form = useForm<FarmerRegisterData>({
        resolver: zodResolver(farmerRegisterSchema),
        defaultValues: {
            name: '', aadhaarNumber: '', phoneNumber: '', address: '', city: '', state: '', pincode: '', landSizeAcres: 0,
        },
    });
    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4">
                <FormField control={form.control} name="name" render={({ field }) => (
                   <FormItem><FormLabel>{T.fullName}</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
               )} />
               <FormField control={form.control} name="aadhaarNumber" render={({ field }) => (
                   <FormItem><FormLabel>{T.aadhaar}</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
               )} />
               <FormField control={form.control} name="phoneNumber" render={({ field }) => (
                   <FormItem><FormLabel>{T.phone}</FormLabel><FormControl><Input type="tel" {...field} /></FormControl><FormMessage /></FormItem>
               )} />
               <FormField control={form.control} name="address" render={({ field }) => (
                   <FormItem><FormLabel>{T.address}</FormLabel><FormControl><Input {...field} placeholder={T.addressPlaceholder} /></FormControl><FormMessage /></FormItem>
               )} />
               <div className="grid grid-cols-2 gap-4">
                   <FormField control={form.control} name="city" render={({ field }) => (
                       <FormItem><FormLabel>{T.city}</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                   )} />
                   <FormField control={form.control} name="state" render={({ field }) => (
                       <FormItem><FormLabel>{T.state}</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                   )} />
               </div>
               <div className="grid grid-cols-2 gap-4">
                   <FormField control={form.control} name="pincode" render={({ field }) => (
                       <FormItem><FormLabel>{T.pincode}</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
                   )} />
                   <FormField control={form.control} name="landSizeAcres" render={({ field }) => (
                       <FormItem><FormLabel>{T.landSize}</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
                   )} />
               </div>
                <Button type="submit" className="w-full mt-4" disabled={isSubmitting}>
                    {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : T.register}
                </Button>
            </form>
        </Form>
    );
};

export function AuthForm() {
  const { getUiText } = useLanguage();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<'farmer' | 'company'>('farmer');
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();
  const { user, loading, login } = useAuth();
  
  const T = getUiText().auth;

  useEffect(() => {
    if (user) {
        router.replace('/home');
    }
  }, [user, router]);
  

  const handleFarmerRegistration = async (data: FarmerRegisterData) => {
    setIsSubmitting(true);
    try {
        const aadhaarExists = await findUserByAadhaar(data.aadhaarNumber);
        if (aadhaarExists) {
            toast({ variant: 'destructive', title: T.error, description: T.errorAadhaarExists });
            setIsSubmitting(false);
            return;
        }

        const phoneExists = await findUserByPhone(data.phoneNumber);
        if (phoneExists) {
            toast({ variant: 'destructive', title: T.error, description: T.errorPhoneExists });
            setIsSubmitting(false);
            return;
        }

        const newUser = await addUser({ ...data, role: 'farmer' } as any);
        login(newUser);
        toast({ title: T.regSuccess, description: T.loginSuccessDesc });
        router.push('/home');

    } catch (error: any) {
       toast({
          variant: 'destructive',
          title: T.error,
          description: error.message || T.errorCouldNotRegister,
        });
    } finally {
        setIsSubmitting(false);
    }
  }

  const handleCompanyRegistration = async (data: CompanyRegisterData) => {
    setIsSubmitting(true);
    try {
        const emailExists = await findUserByEmail(data.email);
        if (emailExists) {
            toast({ variant: 'destructive', title: T.error, description: T.errorEmailExists });
            setIsSubmitting(false);
            return;
        }
        
        // 1. Create user in Firebase Auth
        const userCredential = await createUserWithEmailAndPassword(auth, data.email, data.password);
        const authUser = userCredential.user;

        // 2. Create user document in Firestore, linking to the auth UID
        const { confirmPassword, password, ...companyData } = data;
        await addUser({ 
            id: authUser.uid,
            ...companyData, 
            role: 'company', 
            name: data.companyName 
        });

        toast({ title: T.regSuccess, description: T.regSuccessDesc });
        setAuthMode('login');

    } catch (error: any) {
        console.error("Error adding document: ", error);
        toast({ variant: 'destructive', title: T.error, description: error.message || T.errorCouldNotRegister });
    } finally {
        setIsSubmitting(false);
    }
  }

  const handleCompanyLogin = async (data: CompanyLoginData) => {
     setIsSubmitting(true);
    try {
        // 1. Sign in with Firebase Auth
        const userCredential = await signInWithEmailAndPassword(auth, data.email, data.password);
        const authUser = userCredential.user;

        // 2. Fetch user profile from Firestore
        const userProfile = await findUserByEmail(data.email);
        
        if (!userProfile || userProfile.role !== 'company') {
            toast({ variant: 'destructive', title: T.login, description: T.errorInvalidCreds });
            setIsSubmitting(false);
            return;
        }
        
        login(userProfile as any);
        toast({ title: T.loginSuccess, description: T.loginSuccessDesc });
        router.push('/home');

    } catch (error: any) {
        console.error("Error logging in: ", error);
        let errorMessage = T.errorInvalidCreds;
        if (error.code === 'auth/invalid-credential' || error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password') {
            errorMessage = "Invalid credentials. Please check your email and password.";
        } else if (error.message) {
            errorMessage = error.message;
        }
        toast({ variant: 'destructive', title: T.error, description: errorMessage });
    } finally {
        setIsSubmitting(false);
    }
  }

  const handleFarmerLogin = async (data: FarmerLoginData) => {
    setIsSubmitting(true);
    try {
        const user = await findUserByPhone(data.phoneNumber);
        if (!user || user.role !== 'farmer') {
             toast({ variant: 'destructive', title: T.login, description: T.errorNotRegistered });
             setIsSubmitting(false);
             return;
        }

        login(user);
        toast({ title: T.loginSuccess, description: T.loginSuccessDesc });
        router.push('/home');
    } catch (error) {
        console.error("Error logging in: ", error);
        toast({ variant: 'destructive', title: T.error, description: T.errorUnexpected });
    } finally {
        setIsSubmitting(false);
    }
  };
  

  if (loading || user) {
    return (
        <Card className="bg-transparent border-0 shadow-none">
            <CardHeader className="text-center p-0 mb-6">
                 <Skeleton className="h-8 w-3/4 mx-auto" />
                 <Skeleton className="h-6 w-1/2 mx-auto mt-2" />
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
      <CardHeader className="text-center p-0 mb-6">
        <CardTitle className="text-3xl font-bold text-card-foreground">{getUiText().appName}</CardTitle>
        <CardDescription>
            {authMode === 'login' ? T.loginTitle(T[activeTab]) : T.registerTitle(T[activeTab])}
        </CardDescription>
      </CardHeader>
      <CardContent className="p-0">
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="w-full">
            <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="farmer">{T.farmer}</TabsTrigger>
                <TabsTrigger value="company">{T.company}</TabsTrigger>
            </TabsList>
        </Tabs>
        
        {authMode === 'login' ? (
            activeTab === 'farmer' 
                ? <FarmerLoginForm onSubmit={handleFarmerLogin} isSubmitting={isSubmitting} T={T} /> 
                : <CompanyLoginForm onSubmit={handleCompanyLogin} isSubmitting={isSubmitting} T={T} />
        ) : (
            activeTab === 'farmer' 
                ? <FarmerRegisterForm onSubmit={handleFarmerRegistration} isSubmitting={isSubmitting} T={T} />
                : <CompanyRegisterForm onSubmit={handleCompanyRegistration} isSubmitting={isSubmitting} T={T} />
        )}
        
        <Button variant="link" className="w-full mt-4" onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')}>
            {authMode === 'login' ? T.noAccount : T.hasAccount}
        </Button>
      </CardContent>
    </Card>
  );
}
