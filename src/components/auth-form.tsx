
'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { useLanguage } from '@/context/language-context';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';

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
    phoneNumber: z.string().min(10, "Phone number is required"),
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

type UserType = 'farmer' | 'company';

export function AuthForm() {
  const { getUiText } = useLanguage();
  const { toast } = useToast();
  const [userType, setUserType] = useState<UserType>('farmer');
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [isOtpOpen, setIsOtpOpen] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [otp, setOtp] = useState('');

  const currentUiText = getUiText();
  const T = currentUiText.auth;
  
  const formSchema = userType === 'farmer' 
    ? (authMode === 'login' ? farmerLoginSchema : farmerRegisterSchema) 
    : (authMode === 'login' ? companyLoginSchema : companyRegisterSchema);
    
  const form = useForm({
    resolver: zodResolver(formSchema),
    defaultValues: {
        // Farmer fields
        name: '',
        aadhaarNumber: '',
        phoneNumber: '',
        address: '',
        city: '',
        state: '',
        pincode: '',
        landSizeAcres: 0,
        // Company fields
        companyName: '',
        email: '',
        password: '',
    }
  });

  const handleAuthSubmit = (data: any) => {
    console.log('Auth attempt:', { userType, authMode, data });
    setIsOtpOpen(true);
    toast({
        title: T.otpSent,
        description: T.otpSentDesc,
    });
  };

  const handleOtpVerify = () => {
    setIsVerifying(true);
    setTimeout(() => {
        setIsVerifying(false);
        // Mock OTP check
        if (otp === '123456') {
            setIsOtpOpen(false);
            setOtp('');

            // Store user data in localStorage to simulate session
            const userData = {
                ...form.getValues(),
                role: userType,
                name: userType === 'farmer' ? form.getValues().name : form.getValues().companyName
            };
            if (typeof window !== 'undefined') {
                localStorage.setItem('loggedInUser', JSON.stringify(userData));
            }
            
            form.reset();
            toast({
                title: authMode === 'login' ? T.loginSuccess : T.regSuccess,
                description: authMode === 'login' ? T.loginSuccessDesc : T.regSuccessDesc,
            });

            // Redirect on successful login/registration with userType
            window.location.href = `/home?userType=${userType}`;
        } else {
            toast({
                variant: 'destructive',
                title: T.error,
                description: T.invalidOtp,
            });
        }
    }, 1000);
  }

  const renderFarmerForm = () => (
    <>
      {authMode === 'login' ? (
         <FormField control={form.control} name="aadhaarNumber" render={({ field }) => (
            <FormItem><FormLabel>{T.aadhaar}</FormLabel><FormControl><Input type="text" {...field} /></FormControl><FormMessage /></FormItem>
        )} />
      ) : (
        <div className="space-y-4">
            <FormField control={form.control} name="name" render={({ field }) => (
                <FormItem><FormLabel>{T.fullName}</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
            )} />
            <div className="grid grid-cols-2 gap-4">
                <FormField control={form.control} name="aadhaarNumber" render={({ field }) => (
                    <FormItem><FormLabel>{T.aadhaar}</FormLabel><FormControl><Input type="text" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="phoneNumber" render={({ field }) => (
                    <FormItem><FormLabel>{T.phone}</FormLabel><FormControl><Input type="text" {...field} /></FormControl><FormMessage /></FormItem>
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
      )}
    </>
  );

  const renderCompanyForm = () => (
    <>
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
    </>
  );

  return (
    <>
    <Card className="bg-transparent border-0 shadow-none">
      <CardHeader className="text-center p-0 mb-4">
        <CardTitle className="text-3xl font-bold text-card-foreground">{authMode === 'login' ? T.loginTitle(T[userType]) : T.registerTitle(T[userType])}</CardTitle>
        <CardDescription className="text-card-foreground/80">
            <Tabs value={userType} onValueChange={(val) => setUserType(val as UserType)} className="w-full pt-4">
                <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="farmer">{T.farmer}</TabsTrigger>
                    <TabsTrigger value="company">{T.company}</TabsTrigger>
                </TabsList>
            </Tabs>
        </CardDescription>
      </CardHeader>
      <CardContent className="p-0">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleAuthSubmit)} className="space-y-4">
            {userType === 'farmer' ? renderFarmerForm() : renderCompanyForm()}
            
            <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
              {authMode === 'login' ? T.login : T.register}
            </Button>
          </form>
        </Form>
        <Button variant="link" onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')} className="w-full mt-4 text-card-foreground/80">
          {authMode === 'login' ? `${T.register}...` : `${T.login}...`}
        </Button>
      </CardContent>
    </Card>

    <Dialog open={isOtpOpen} onOpenChange={setIsOtpOpen}>
        <DialogContent>
            <DialogHeader>
                <DialogTitle>{T.otpTitle}</DialogTitle>
                <DialogDescription>{T.otpDescription}</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
                <Input placeholder={T.otpInput} value={otp} onChange={e => setOtp(e.target.value)} maxLength={6} />
            </div>
            <DialogFooter>
                <Button onClick={handleOtpVerify} disabled={isVerifying}>
                    {isVerifying && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {T.verify}
                </Button>
            </DialogFooter>
        </DialogContent>
    </Dialog>
    </>
  );
}
