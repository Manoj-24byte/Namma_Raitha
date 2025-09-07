
'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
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
import { firestore, auth } from '@/lib/firebase';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/auth-context';
import { RecaptchaVerifier, signInWithPhoneNumber, type ConfirmationResult } from 'firebase/auth';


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
});

const farmerLoginSchema = z.object({
  phoneNumber: z.string().min(10, "A valid phone number is required.").refine(val => val.length > 0 && /^\d{10}$/.test(val), { message: "Phone number must be 10 digits." }),
  password: z.string().length(12, "Aadhaar password must be 12 digits."),
});

const companyLoginSchema = z.object({
  email: z.string().email("Please enter a valid email."),
  password: z.string().min(1, "Password is required"),
});

const otpSchema = z.object({
  otp: z.string().length(6, "OTP must be 6 digits."),
});

type FarmerLoginData = z.infer<typeof farmerLoginSchema>;
type CompanyLoginData = z.infer<typeof companyLoginSchema>;
type FarmerRegisterData = z.infer<typeof farmerRegisterSchema>;
type CompanyRegisterData = z.infer<typeof companyRegisterSchema>;
type OtpData = z.infer<typeof otpSchema>;


const FarmerLoginForm = ({ onSubmit, isSubmitting, T }) => {
    const form = useForm<FarmerLoginData>({
        resolver: zodResolver(farmerLoginSchema),
        defaultValues: { phoneNumber: '', password: '' },
    });
    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4">
                <FormField control={form.control} name="phoneNumber" render={({ field }) => (
                    <FormItem><FormLabel>{T.phone}</FormLabel><FormControl><Input type="tel" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="password" render={({ field }) => (
                    <FormItem><FormLabel>Password (Aadhaar Number)</FormLabel><FormControl><Input type="password" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <Button type="submit" className="w-full mt-4" disabled={isSubmitting}>
                    {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {T.login}
                </Button>
            </form>
        </Form>
    );
};

const CompanyLoginForm = ({ onSubmit, isSubmitting, T }) => {
    const form = useForm<CompanyLoginData>({
        resolver: zodResolver(companyLoginSchema),
        defaultValues: { email: '', password: '' },
    });
    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4">
                <FormField control={form.control} name="email" render={({ field }) => (
                    <FormItem><FormLabel>{T.email}</FormLabel><FormControl><Input type="email" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                 <FormField control={form.control} name="password" render={({ field }) => (
                    <FormItem><FormLabel>{T.password}</FormLabel><FormControl><Input type="password" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <Button type="submit" className="w-full mt-4" disabled={isSubmitting}>
                    {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {T.login}
                </Button>
            </form>
        </Form>
    );
};

const FarmerRegisterForm = ({ onSubmit, isSubmitting, T, isRecaptchaReady }) => {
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
                <Button type="submit" className="w-full mt-4" disabled={isSubmitting || !isRecaptchaReady}>
                    {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {!isRecaptchaReady ? "Please wait..." : isSubmitting ? "Submitting..." : T.register}
                </Button>
            </form>
        </Form>
    );
};

const CompanyRegisterForm = ({ onSubmit, isSubmitting, T }) => {
    const form = useForm<CompanyRegisterData>({
        resolver: zodResolver(companyRegisterSchema),
        defaultValues: { companyName: '', email: '', password: '' },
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
                    <FormItem><FormLabel>{T.password}</FormLabel><FormControl><Input type="password" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <Button type="submit" className="w-full mt-4" disabled={isSubmitting}>
                    {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {T.register}
                </Button>
            </form>
        </Form>
    );
};

const OtpForm = ({ onSubmit, isSubmitting, T, onResend, canResend, timer }) => {
    const form = useForm<OtpData>({
        resolver: zodResolver(otpSchema),
        defaultValues: { otp: '' }
    });
    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4">
                <FormField control={form.control} name="otp" render={({ field }) => (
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
                 <div className="text-center text-sm">
                    <Button
                        type="button"
                        variant="link"
                        onClick={onResend}
                        disabled={!canResend}
                        className="p-0 h-auto"
                    >
                        Resend OTP
                    </Button>
                    {!canResend && <span className="text-muted-foreground ml-2">(in {timer}s)</span>}
                </div>
            </form>
        </Form>
    );
}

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
  
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const [resendCooldown, setResendCooldown] = useState(false);
  const [timer, setTimer] = useState(60);
  const [isRecaptchaReady, setIsRecaptchaReady] = useState(false);
  
  const recaptchaVerifierRef = useRef<RecaptchaVerifier | null>(null);
  const T = getUiText().auth;

  useEffect(() => {
    if (user) {
        router.replace('/home');
    }
  }, [user, router]);
  

  useEffect(() => {
    // Only setup reCAPTCHA if we are in the farmer registration mode
    if (authMode === 'register' && activeTab === 'farmer' && !recaptchaVerifierRef.current) {
        const verifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
          'size': 'invisible',
          'callback': () => {
            setIsRecaptchaReady(true);
          },
          'expired-callback': () => {
            setIsRecaptchaReady(false);
            toast({
              variant: 'destructive',
              title: 'reCAPTCHA Expired',
              description: 'Please try registering again.',
            });
          }
        });

        recaptchaVerifierRef.current = verifier;

        // Render the verifier
        verifier.render().then(() => {
          setIsRecaptchaReady(true);
        }).catch((error) => {
          console.error("reCAPTCHA render error:", error);
          toast({
              variant: 'destructive',
              title: 'reCAPTCHA Error',
              description: 'Could not load reCAPTCHA. Please refresh the page.',
          });
          setIsRecaptchaReady(false);
        });
    }

    // Cleanup function to run when the dependencies change or component unmounts
    return () => {
      if (recaptchaVerifierRef.current) {
        recaptchaVerifierRef.current.clear(); // Destroy the instance
        recaptchaVerifierRef.current = null;
      }
      setIsRecaptchaReady(false);
    };
  }, [authMode, activeTab, auth, toast]);


  const startResendCooldown = useCallback(() => {
    setResendCooldown(true);
    setTimer(60);
    const interval = setInterval(() => {
        setTimer(prev => {
            if (prev <= 1) {
                clearInterval(interval);
                setResendCooldown(false);
                return 0;
            }
            return prev - 1;
        });
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const sendOtp = async (phoneNumber: string) => {
     setIsSubmitting(true);
     try {
        const fullPhoneNumber = `+91${phoneNumber}`;
        const verifier = recaptchaVerifierRef.current;
        if (!verifier) {
            throw new Error("Recaptcha verifier not initialized.");
        }
        
        const result = await signInWithPhoneNumber(auth, fullPhoneNumber, verifier);

        setConfirmationResult(result);
        setRegistrationData({ ...registrationData, phoneNumber });
        toast({ title: T.otpSent, description: T.otpSentDesc });
        startResendCooldown();
        return true;
     } catch(error: any) {
        console.error("Firebase Auth Error: ", error);
        toast({
          variant: 'destructive',
          title: T.error,
          description: error.message || 'Failed to send OTP. Please try again.',
        });
        return false;
     } finally {
        setIsSubmitting(false);
     }
  }

  const handleFarmerRegistration = async (data: FarmerRegisterData) => {
    setIsSubmitting(true);
    try {
        const usersRef = collection(firestore, "users");

        const qAadhaar = query(usersRef, where("aadhaarNumber", "==", data.aadhaarNumber));
        const aadhaarSnapshot = await getDocs(qAadhaar);
        if (!aadhaarSnapshot.empty) {
            toast({ variant: 'destructive', title: T.error, description: "A user with this Aadhaar number already exists." });
            return;
        }

        const qPhone = query(usersRef, where("phoneNumber", "==", data.phoneNumber));
        const phoneSnapshot = await getDocs(qPhone);
        if (!phoneSnapshot.empty) {
            toast({ variant: 'destructive', title: T.error, description: "This phone number is already registered." });
            return;
        }
      
      setRegistrationData({...data, role: 'farmer'});
      const otpSent = await sendOtp(data.phoneNumber);
      if (otpSent) {
        setShowOtpForm(true);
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
    toast({ title: "Registration in progress...", description: "Please wait while we create your account." });
    setAuthMode('login');

    try {
        const usersRef = collection(firestore, "users");
        const q = query(usersRef, where("email", "==", data.email));
        const querySnapshot = await getDocs(q);
        
        if (!querySnapshot.empty) {
            toast({ variant: 'destructive', title: T.error, description: 'A company with this email already exists.' });
            setAuthMode('register'); // Go back to register screen on failure
            return;
        }

        await addDoc(usersRef, { ...data, role: 'company' });
        toast({ title: "Registration Successful!", description: "Please log in with your new credentials." });

    } catch (error) {
        console.error("Error adding document: ", error);
        toast({ variant: 'destructive', title: T.error, description: 'Could not complete registration.' });
        setAuthMode('register'); // Go back to register screen on failure
    } finally {
        setIsSubmitting(false);
    }
  }

  const handleLogin = async (data: FarmerLoginData | CompanyLoginData) => {
    setIsSubmitting(true);

    try {
        const usersRef = collection(firestore, 'users');
        let q;

        if ('phoneNumber' in data) { // Farmer login
            q = query(usersRef, 
                where("phoneNumber", "==", data.phoneNumber), 
                where("aadhaarNumber", "==", data.password),
                where("role", "==", "farmer")
            );
        } else { // Company login
            q = query(usersRef, 
                where("email", "==", data.email),
                where("password", "==", data.password),
                where("role", "==", "company")
            );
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
  
  const handleOtpSubmit = async (data: OtpData) => {
     setIsSubmitting(true);
     if (!confirmationResult) {
        toast({ variant: 'destructive', title: T.error, description: "Verification session expired. Please try again." });
        setIsSubmitting(false);
        return;
     }

     try {
        await confirmationResult.confirm(data.otp);
        // User is now signed in with Firebase Auth, now create user doc in Firestore
        await addDoc(collection(firestore, "users"), registrationData);

        toast({ title: T.regSuccess, description: "You can now log in with your phone number." });
        setShowOtpForm(false);
        setAuthMode('login');
        setRegistrationData(null);
        setConfirmationResult(null);

     } catch(error: any) {
        console.error("Firebase OTP Error:", error);
        toast({
          variant: 'destructive',
          title: T.error,
          description: error.code === 'auth/invalid-verification-code' ? T.invalidOtp : 'OTP verification failed.',
        });
     } finally {
        setIsSubmitting(false);
     }
  };

  const handleResendOtp = async () => {
    if (!registrationData?.phoneNumber || resendCooldown) return;
    await sendOtp(registrationData.phoneNumber);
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
  
  if (showOtpForm) {
    return (
        <Card className="bg-transparent border-0 shadow-none">
            <CardHeader className="text-center p-0 mb-6">
                <CardTitle className="text-3xl font-bold text-card-foreground">{T.otpTitle}</CardTitle>
                <CardDescription>{T.otpDescription}</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
                <OtpForm 
                    onSubmit={handleOtpSubmit} 
                    isSubmitting={isSubmitting} 
                    T={T} 
                    onResend={handleResendOtp}
                    canResend={!resendCooldown}
                    timer={timer}
                />
            </CardContent>
        </Card>
    );
  }

  return (
    <>
    {/* This div is essential for the invisible reCAPTCHA to work */}
    <div id="recaptcha-container"></div>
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
            activeTab === 'farmer' 
                ? <FarmerLoginForm onSubmit={handleLogin} isSubmitting={isSubmitting} T={T} /> 
                : <CompanyLoginForm onSubmit={handleLogin} isSubmitting={isSubmitting} T={T} />
        ) : (
            activeTab === 'farmer' 
                ? <FarmerRegisterForm onSubmit={handleFarmerRegistration} isSubmitting={isSubmitting} T={T} isRecaptchaReady={isRecaptchaReady} />
                : <CompanyRegisterForm onSubmit={handleCompanyRegistration} isSubmitting={isSubmitting} T={T} />
        )}
        
        <Button variant="link" className="w-full mt-4" onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')}>
            {authMode === 'login' ? "Don't have an account? Register" : "Already have an account? Login"}
        </Button>
      </CardContent>
    </Card>
    </>
  );
}
