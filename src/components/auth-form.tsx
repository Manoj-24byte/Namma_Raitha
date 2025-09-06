
'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useLanguage } from '@/context/language-context';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';
import { Skeleton } from './ui/skeleton';

const farmerLoginSchema = z.object({
  aadhaarNumber: z.string().length(12, "Aadhaar must be 12 digits"),
});
const companyLoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1, "Password is required"),
});

const farmerRegisterSchema = z.object({
    name: z.string().min(1, "Name is required"),
    aadhaarNumber: z.string().length(12, "Aadhaar must be 12 digits"),
    phoneNumber: z.string().min(10, "Phone number is required. Include country code, e.g., +91..."),
    address: z.string().min(1, "Address is required"),
    city: z.string().min(1, "City is required"),
    state: z.string().min(1, "State is required"),
    pincode: z.string().length(6, "Pincode must be 6 digits"),
    landSizeAcres: z.coerce.number().min(0, "Land size must be a positive number"),
});
const companyRegisterSchema = z.object({
    companyName: z.string().min(1, "Company name is required"),
    email: z.string().email(),
    password: z.string().min(8, "Password must be at least 8 characters"),
});
const otpSchema = z.object({
    otp: z.string().length(6, "OTP must be 6 digits."),
});


type UserType = 'farmer' | 'company';
type AuthMode = 'login' | 'register';

export function AuthForm() {
  const { getUiText } = useLanguage();
  const { toast } = useToast();
  const [userType, setUserType] = useState<UserType>('farmer');
  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const [showOtpView, setShowOtpView] = useState(false);
  const [pendingFarmerData, setPendingFarmerData] = useState<any>(null);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const currentUiText = getUiText();
  const T = currentUiText.auth;
  
  const formSchema = showOtpView
    ? otpSchema
    : userType === 'farmer' 
        ? (authMode === 'login' ? farmerLoginSchema : farmerRegisterSchema) 
        : (authMode === 'login' ? companyLoginSchema : companyRegisterSchema);
    
  const form = useForm({
    resolver: zodResolver(formSchema),
    defaultValues: {
        name: '',
        aadhaarNumber: '',
        phoneNumber: '',
        address: '',
        city: '',
        state: '',
        pincode: '',
        landSizeAcres: 0,
        companyName: '',
        email: '',
        password: '',
        otp: '',
    },
  });

  useEffect(() => {
    form.reset({
        name: '',
        aadhaarNumber: '',
        phoneNumber: '',
        address: '',
        city: '',
        state: '',
        pincode: '',
        landSizeAcres: 0,
        companyName: '',
        email: '',
        password: '',
        otp: '',
    });
  }, [userType, authMode, form]);

  const handleFarmerRegistration = async (data: z.infer<typeof farmerRegisterSchema>) => {
    setIsSubmitting(true);
    try {
        const userDbString = localStorage.getItem('user_database');
        const userDb = userDbString ? JSON.parse(userDbString) : [];
        const aadhaarExists = userDb.some(u => u.identifier === data.aadhaarNumber && u.role === 'farmer');
        const phoneExists = userDb.some(u => u.phoneNumber === data.phoneNumber && u.role === 'farmer');

        if (aadhaarExists) {
            toast({
                variant: 'destructive',
                title: 'Registration Failed',
                description: 'A user with this Aadhaar number already exists.',
            });
            setIsSubmitting(false);
            return;
        }

        if (phoneExists) {
            toast({
                variant: 'destructive',
                title: 'Registration Failed',
                description: 'This phone number is already registered.',
            });
            setIsSubmitting(false);
            return;
        }

        const response = await fetch('/api/send-otp', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ phoneNumber: data.phoneNumber }),
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || 'Failed to send OTP.');
        }
        
        setPendingFarmerData(data);
        setShowOtpView(true);
        form.reset({ otp: '' });
        toast({
          title: T.otpSent,
          description: T.otpSentDesc,
        });

    } catch (error: any) {
         toast({
            variant: 'destructive',
            title: 'Failed to send OTP',
            description: error.message,
        });
    } finally {
        setIsSubmitting(false);
    }
  };

  const handleOtpVerification = async (data: { otp: string }) => {
    setIsSubmitting(true);
    try {
        const response = await fetch('/api/verify-otp', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ phoneNumber: pendingFarmerData.phoneNumber, otp: data.otp }),
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || 'OTP verification failed.');
        }
        
        const userDbString = localStorage.getItem('user_database');
        const userDb = userDbString ? JSON.parse(userDbString) : [];

        const newUser = {
            ...pendingFarmerData,
            role: 'farmer',
            identifier: pendingFarmerData.aadhaarNumber,
            name: pendingFarmerData.name,
        };
        userDb.push(newUser);
        localStorage.setItem('user_database', JSON.stringify(userDb));

        toast({
            title: T.regSuccess,
            description: T.regSuccessDesc,
        });

        setAuthMode('login');
        setShowOtpView(false);
        setPendingFarmerData(null);
        form.reset();

    } catch (error: any) {
        toast({
            variant: 'destructive',
            title: T.error,
            description: error.message || T.invalidOtp,
        });
    } finally {
        setIsSubmitting(false);
    }
  }


  const handleAuthSubmit = (data: any) => {
    if (authMode === 'register' && userType === 'farmer') {
        handleFarmerRegistration(data);
        return;
    }

    setIsSubmitting(true);
    setTimeout(() => {
        const userDbString = localStorage.getItem('user_database');
        const userDb = userDbString ? JSON.parse(userDbString) : [];

        if (authMode === 'register') { // Company registration
            const identifier = data.email;
            const userExists = userDb.some(u => u.identifier === identifier && u.role === 'company');

            if (userExists) {
                toast({
                    variant: 'destructive',
                    title: 'Registration Failed',
                    description: 'A user with these details already exists.',
                });
            } else {
                const newUser = {
                    ...data,
                    role: 'company',
                    identifier: identifier,
                    name: data.companyName,
                };
                userDb.push(newUser);
                localStorage.setItem('user_database', JSON.stringify(userDb));
                toast({
                    title: T.regSuccess,
                    description: "You can now log in with your credentials.",
                });
                setAuthMode('login');
                form.reset();
            }
        } else { // Login mode (both farmer and company)
             const identifier = userType === 'farmer' ? data.aadhaarNumber : data.email;
             const foundUser = userDb.find(u => u.identifier === identifier && u.role === userType);

             if (foundUser) {
                 if (userType === 'company' && foundUser.password !== data.password) {
                     toast({
                        variant: 'destructive',
                        title: 'Login Failed',
                        description: 'Invalid email or password.',
                    });
                 } else {
                    localStorage.setItem('loggedInUser', JSON.stringify(foundUser));
                    toast({
                        title: T.loginSuccess,
                        description: T.loginSuccessDesc,
                    });
                    window.location.href = `/home`;
                 }
             } else {
                 toast({
                    variant: 'destructive',
                    title: 'Login Failed',
                    description: 'User not found. Please register first.',
                 });
             }
        }

        setIsSubmitting(false);
    }, 1000);
  };
  
  const handleTabChange = (value: string) => {
    setUserType(value as UserType);
    setShowOtpView(false);
  }
  
  const toggleAuthMode = () => {
    setAuthMode(authMode === 'login' ? 'register' : 'login');
    setShowOtpView(false);
  }

  const renderFarmerForm = () => (
    <>
      {authMode === 'login' ? (
         <FormField control={form.control} name="aadhaarNumber" render={({ field }) => (
            <FormItem><FormLabel>{T.aadhaar}</FormLabel><FormControl><Input type="text" {...field} /></FormControl><FormMessage /></FormItem>
        )} />
      ) : (
        <>
        <div className="space-y-4">
            <FormField control={form.control} name="name" render={({ field }) => (
                <FormItem><FormLabel>{T.fullName}</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
            )} />
            <div className="grid grid-cols-2 gap-4">
                <FormField control={form.control} name="aadhaarNumber" render={({ field }) => (
                    <FormItem><FormLabel>{T.aadhaar}</FormLabel><FormControl><Input type="text" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="phoneNumber" render={({ field }) => (
                    <FormItem><FormLabel>{T.phone}</FormLabel><FormControl><Input type="text" {...field} placeholder="+91..." /></FormControl><FormMessage /></FormItem>
                )} />
            </div>
             <FormField control={form.control} name="address" render={({ field }) => (
                <FormItem><FormLabel>{T.address}</FormLabel><FormControl><Input {...field} placeholder={T.addressPlaceholder} /></FormControl><FormMessage /></FormItem>
            )} />
             <div className="grid grid-cols-3 gap-4">
                 <FormField control={form.control} name="city" render={({ field }) => (
                    <FormItem><FormLabel>{T.city}</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                 <FormField control={form.control} name="state" render={({ field }) => (
                    <FormItem><FormLabel>{T.state}</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                 <FormField control={form.control} name="pincode" render={({ field }) => (
                    <FormItem><FormLabel>{T.pincode}</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
            </div>
            <FormField control={form.control} name="landSizeAcres" render={({ field }) => (
                <FormItem><FormLabel>{T.landSize}</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
            )} />
        </div>
        </>
      )}
    </>
  );

  const renderCompanyForm = () => (
    <div className="space-y-4">
        {authMode === 'register' && (
            <FormField control={form.control} name="companyName" render={({ field }) => (
                <FormItem><FormLabel>{T.companyName}</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
            )} />
        )}
        <FormField control={form.control} name="email" render={({ field }) => (
            <FormItem><FormLabel>{T.email}</FormLabel><FormControl><Input type="email" {...field} /></FormControl><FormMessage /></FormItem>
        )} />
        <FormField control={form.control} name="password" render={({ field }) => (
            <FormItem><FormLabel>{T.password}</FormLabel><FormControl><Input type="password" {...field} /></FormControl><FormMessage /></FormItem>
        )} />
    </div>
  );

  const renderOtpForm = () => (
    <div className="space-y-4">
        <FormField
            control={form.control}
            name="otp"
            render={({ field }) => (
                <FormItem>
                    <FormLabel>{T.otpInput}</FormLabel>
                    <FormControl>
                        <Input {...field} placeholder="______" className="text-center tracking-[1em]" />
                    </FormControl>
                    <FormMessage />
                </FormItem>
            )}
        />
    </div>
  );
  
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
                <Skeleton className="h-6 w-full" />
            </CardContent>
        </Card>
    )
  }

  const getTitle = () => {
    if (showOtpView) return T.otpTitle;
    return authMode === 'login' ? T.loginTitle(T[userType]) : T.registerTitle(T[userType]);
  };
  
  const getButtonText = () => {
    if (showOtpView) return T.verify;
    return authMode === 'login' ? T.login : T.register;
  };
  
  const getSubmittingText = () => {
    if (showOtpView) return T.verifying;
    if (authMode === 'register' && userType === 'farmer') return "Sending OTP...";
    return isSubmitting ? "Submitting..." : getButtonText();
  }


  return (
    <Card className="bg-transparent border-0 shadow-none">
      <CardHeader className="text-center p-0 mb-4">
        <CardTitle className="text-3xl font-bold text-card-foreground">{getTitle()}</CardTitle>
        {showOtpView && <CardDescription>{T.otpDescription}</CardDescription>}
      </CardHeader>
      <CardContent className="p-0">
        <Form {...form}>
            <form onSubmit={form.handleSubmit(showOtpView ? handleOtpVerification : handleAuthSubmit)}>
                {!showOtpView ? (
                    <Tabs value={userType} onValueChange={handleTabChange} className="w-full">
                        <TabsList className="grid w-full grid-cols-2">
                            <TabsTrigger value="farmer">{T.farmer}</TabsTrigger>
                            <TabsTrigger value="company">{T.company}</TabsTrigger>
                        </TabsList>
                        <TabsContent value="farmer" className="space-y-4 pt-4">
                            {renderFarmerForm()}
                        </TabsContent>
                        <TabsContent value="company" className="space-y-4 pt-4">
                            {renderCompanyForm()}
                        </TabsContent>
                    </Tabs>
                ) : (
                    <div className="pt-4">{renderOtpForm()}</div>
                )}
                
                <Button type="submit" className="w-full mt-4" disabled={isSubmitting}>
                    {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {isSubmitting ? getSubmittingText() : getButtonText()}
                </Button>
            </form>
        </Form>
        {!showOtpView && (
             <Button variant="link" onClick={toggleAuthMode} className="w-full mt-2 text-card-foreground/80">
                {authMode === 'login' ? `${T.register}...` : `${T.login}...`}
             </Button>
        )}
      </CardContent>
    </Card>
  );
}
