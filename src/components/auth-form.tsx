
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
import { collection, query, where, getDocs, addDoc } from 'firebase/firestore';
import { firestore } from '@/lib/firebase';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/auth-context';


const farmerRegisterSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters."),
  aadhaarNumber: z.string().length(12, "Aadhaar must be 12 digits."),
  phoneNumber: z.string().min(10, "A valid phone number is required."),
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
});

const farmerLoginSchema = z.object({
  aadhaarNumber: z.string().length(12, "Aadhaar must be 12 digits."),
});

const companyLoginSchema = z.object({
  companyName: z.string().min(1, "Company name is required."),
  email: z.string().email("Please enter a valid email."),
});

const otpSchema = z.object({
  otp: z.string().length(6, "OTP must be 6 digits."),
});

type FarmerLoginData = z.infer<typeof farmerLoginSchema>;
type CompanyLoginData = z.infer<typeof companyLoginSchema>;
type FarmerRegisterData = z.infer<typeof farmerRegisterSchema>;
type CompanyRegisterData = z.infer<typeof companyRegisterSchema>;


export function AuthForm() {
  const { getUiText } = useLanguage();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<'farmer' | 'company'>('farmer');
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showOtpForm, setShowOtpForm] = useState(false);
  const [registrationData, setRegistrationData] = useState<any>(null);
  const router = useRouter();
  const { user, loading, login } = useAuth();

  useEffect(() => {
    if (user) {
        router.replace('/home');
    }
  }, [user, router]);
  

  const T = getUiText().auth;

  // Separate form hooks for each form to preserve state
  const farmerLoginForm = useForm<FarmerLoginData>({
    resolver: zodResolver(farmerLoginSchema),
    defaultValues: { aadhaarNumber: '' },
  });

  const companyLoginForm = useForm<CompanyLoginData>({
    resolver: zodResolver(companyLoginSchema),
    defaultValues: { companyName: '', email: '' },
  });

  const farmerRegisterForm = useForm<FarmerRegisterData>({
    resolver: zodResolver(farmerRegisterSchema),
    defaultValues: {
      name: '',
      aadhaarNumber: '',
      phoneNumber: '',
      address: '',
      city: '',
      state: '',
      pincode: '',
      landSizeAcres: 0,
    },
  });

  const companyRegisterForm = useForm<CompanyRegisterData>({
    resolver: zodResolver(companyRegisterSchema),
    defaultValues: { companyName: '', email: '', password: '' },
  });
  
  const otpForm = useForm({
    resolver: zodResolver(otpSchema),
    defaultValues: {
      otp: '',
    }
  });


  const handleFarmerRegistration = async (data: FarmerRegisterData) => {
    setIsSubmitting(true);
    try {
        const usersRef = collection(firestore, "users");

        const qAadhaar = query(usersRef, where("aadhaarNumber", "==", data.aadhaarNumber));
        const aadhaarSnapshot = await getDocs(qAadhaar);
        if (!aadhaarSnapshot.empty) {
            toast({ variant: 'destructive', title: T.error, description: "A user with this Aadhaar number already exists." });
            setIsSubmitting(false);
            return;
        }

        const qPhone = query(usersRef, where("phoneNumber", "==", data.phoneNumber));
        const phoneSnapshot = await getDocs(qPhone);
        if (!phoneSnapshot.empty) {
            toast({ variant: 'destructive', title: T.error, description: "This phone number is already registered." });
            setIsSubmitting(false);
            return;
        }


      const response = await fetch('/api/send-otp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ phoneNumber: `+91${data.phoneNumber}` }),
      });

      const result = await response.json();

      if (response.ok) {
        setRegistrationData({...data, role: 'farmer'});
        setShowOtpForm(true);
        toast({ title: T.otpSent, description: T.otpSentDesc });
      } else {
        throw new Error(result.error || 'Failed to send OTP.');
      }

    } catch (error: any) {
       toast({
          variant: 'destructive',
          title: T.error,
          description: error.message || 'An unexpected error occurred.',
        });
    } finally {
        setIsSubmitting(false);
    }
  }

  const handleCompanyRegistration = async (data: CompanyRegisterData) => {
    setIsSubmitting(true);
    try {
        const usersRef = collection(firestore, "users");
        const q = query(usersRef, where("email", "==", data.email));
        const querySnapshot = await getDocs(q);
        
        if (!querySnapshot.empty) {
            toast({ variant: 'destructive', title: T.error, description: 'A company with this email already exists.' });
            return;
        }

        await addDoc(usersRef, { ...data, role: 'company' });
        toast({ title: "Registration Successful!", description: "Please log in with your new credentials." });
        setAuthMode('login');

    } catch (error) {
        console.error("Error adding document: ", error);
        toast({ variant: 'destructive', title: T.error, description: 'Could not complete registration.' });
    } finally {
        setIsSubmitting(false);
    }
  }

  const handleLogin = async (data: FarmerLoginData | CompanyLoginData) => {
    setIsSubmitting(true);
    try {
        const usersRef = collection(firestore, 'users');
        let q;

        if ('aadhaarNumber' in data) { // Farmer login
            q = query(usersRef, where("aadhaarNumber", "==", data.aadhaarNumber), where("role", "==", "farmer"));
        } else { // Company login
            q = query(usersRef, where("companyName", "==", data.companyName), where("email", "==", data.email), where("role", "==", "company"));
        }

        const querySnapshot = await getDocs(q);

        if (querySnapshot.empty) {
            toast({ variant: 'destructive', title: "Login Failed", description: "Invalid credentials. Please try again." });
            setIsSubmitting(false);
            return;
        }
        
        const userDoc = querySnapshot.docs[0].data();
        const loggedInUser = { ...userDoc, id: querySnapshot.docs[0].id };
        login(loggedInUser as any);

        toast({ title: T.loginSuccess, description: T.loginSuccessDesc });
        router.push('/home');

    } catch (error) {
        console.error("Error logging in: ", error);
        toast({ variant: 'destructive', title: T.error, description: 'An unexpected error occurred during login.' });
    } finally {
        setIsSubmitting(false);
    }
  }
  
  const handleOtpSubmit = async (data: z.infer<typeof otpSchema>) => {
     setIsSubmitting(true);
     try {
        const response = await fetch('/api/verify-otp', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ phoneNumber: `+91${registrationData.phoneNumber}`, otp: data.otp }),
        });

        const result = await response.json();

        if (response.ok) {
            await addDoc(collection(firestore, "users"), registrationData);
            toast({ title: T.regSuccess, description: "You can now log in with your Aadhaar number." });
            setShowOtpForm(false);
            setRegistrationData(null);
            setAuthMode('login');
        } else {
            throw new Error(result.error || "Failed to verify OTP.");
        }
     } catch(error: any) {
        toast({
          variant: 'destructive',
          title: T.error,
          description: error.message || T.invalidOtp,
        });
     } finally {
        setIsSubmitting(false);
     }
  };

  const onFarmerLoginSubmit = farmerLoginForm.handleSubmit(handleLogin);
  const onCompanyLoginSubmit = companyLoginForm.handleSubmit(handleLogin);
  const onFarmerRegisterSubmit = farmerRegisterForm.handleSubmit(handleFarmerRegistration);
  const onCompanyRegisterSubmit = companyRegisterForm.handleSubmit(handleCompanyRegistration);


  const renderFarmerRegisterForm = () => (
    <Form {...farmerRegisterForm}>
        <form onSubmit={onFarmerRegisterSubmit} className="space-y-4 pt-4">
             <FormField control={farmerRegisterForm.control} name="name" render={({ field }) => (
                <FormItem><FormLabel>{T.fullName}</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
            )} />
            <FormField control={farmerRegisterForm.control} name="aadhaarNumber" render={({ field }) => (
                <FormItem><FormLabel>{T.aadhaar}</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
            )} />
            <FormField control={farmerRegisterForm.control} name="phoneNumber" render={({ field }) => (
                <FormItem><FormLabel>{T.phone}</FormLabel><FormControl><Input type="tel" {...field} /></FormControl><FormMessage /></FormItem>
            )} />
            <FormField control={farmerRegisterForm.control} name="address" render={({ field }) => (
                <FormItem><FormLabel>{T.address}</FormLabel><FormControl><Input {...field} placeholder={T.addressPlaceholder} /></FormControl><FormMessage /></FormItem>
            )} />
            <div className="grid grid-cols-2 gap-4">
                <FormField control={farmerRegisterForm.control} name="city" render={({ field }) => (
                    <FormItem><FormLabel>{T.city}</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={farmerRegisterForm.control} name="state" render={({ field }) => (
                    <FormItem><FormLabel>{T.state}</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                )} />
            </div>
            <div className="grid grid-cols-2 gap-4">
                <FormField control={farmerRegisterForm.control} name="pincode" render={({ field }) => (
                    <FormItem><FormLabel>{T.pincode}</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={farmerRegisterForm.control} name="landSizeAcres" render={({ field }) => (
                    <FormItem><FormLabel>{T.landSize}</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
            </div>
            <Button type="submit" className="w-full mt-4" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {T.register}
            </Button>
        </form>
    </Form>
  );

  const renderCompanyRegisterForm = () => (
    <Form {...companyRegisterForm}>
        <form onSubmit={onCompanyRegisterSubmit} className="space-y-4 pt-4">
            <FormField control={companyRegisterForm.control} name="companyName" render={({ field }) => (
                <FormItem><FormLabel>{T.companyName}</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
            )} />
            <FormField control={companyRegisterForm.control} name="email" render={({ field }) => (
                <FormItem><FormLabel>{T.email}</FormLabel><FormControl><Input type="email" {...field} /></FormControl><FormMessage /></FormItem>
            )} />
            <FormField control={companyRegisterForm.control} name="password" render={({ field }) => (
                <FormItem><FormLabel>{T.password}</FormLabel><FormControl><Input type="password" {...field} /></FormControl><FormMessage /></FormItem>
            )} />
            <Button type="submit" className="w-full mt-4" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {T.register}
            </Button>
        </form>
    </Form>
  );

  const renderFarmerLoginForm = () => (
    <Form {...farmerLoginForm}>
        <form onSubmit={onFarmerLoginSubmit} className="space-y-4 pt-4">
            <FormField control={farmerLoginForm.control} name="aadhaarNumber" render={({ field }) => (
                <FormItem><FormLabel>{T.aadhaar}</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
            )} />
            <Button type="submit" className="w-full mt-4" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {T.login}
            </Button>
        </form>
    </Form>
  );

  const renderCompanyLoginForm = () => (
    <Form {...companyLoginForm}>
        <form onSubmit={onCompanyLoginSubmit} className="space-y-4 pt-4">
            <FormField control={companyLoginForm.control} name="companyName" render={({ field }) => (
                <FormItem><FormLabel>{T.companyName}</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
            )} />
            <FormField control={companyLoginForm.control} name="email" render={({ field }) => (
                <FormItem><FormLabel>{T.email}</FormLabel><FormControl><Input type="email" {...field} /></FormControl><FormMessage /></FormItem>
            )} />
            <Button type="submit" className="w-full mt-4" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {T.login}
            </Button>
        </form>
    </Form>
  );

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
  
  if (showOtpForm) {
    return (
        <Card className="bg-transparent border-0 shadow-none">
            <CardHeader className="text-center p-0 mb-6">
                <CardTitle className="text-3xl font-bold text-card-foreground">{T.otpTitle}</CardTitle>
                <CardDescription>{T.otpDescription}</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
                <Form {...otpForm}>
                    <form onSubmit={otpForm.handleSubmit(handleOtpSubmit)} className="space-y-4 pt-4">
                        <FormField control={otpForm.control} name="otp" render={({ field }) => (
                            <FormItem>
                                <FormLabel>{T.otpInput}</FormLabel>
                                <FormControl><Input {...field} type="number" /></FormControl>
                                <FormMessage />
                            </FormItem>
                        )} />
                        <Button type="submit" className="w-full mt-4" disabled={isSubmitting}>
                            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            {isSubmitting ? T.verifying : T.verify}
                        </Button>
                    </form>
                </Form>
            </CardContent>
        </Card>
    );
  }

  return (
    <Card className="bg-transparent border-0 shadow-none">
      <CardHeader className="text-center p-0 mb-6">
        <CardTitle className="text-3xl font-bold text-card-foreground">Namma Raitha</CardTitle>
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
            activeTab === 'farmer' ? renderFarmerLoginForm() : renderCompanyLoginForm()
        ) : (
            activeTab === 'farmer' ? renderFarmerRegisterForm() : renderCompanyRegisterForm()
        )}
        
        <Button variant="link" className="w-full mt-4" onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')}>
            {authMode === 'login' ? "Don't have an account? Register" : "Already have an account? Login"}
        </Button>
      </CardContent>
    </Card>
  );
}

    