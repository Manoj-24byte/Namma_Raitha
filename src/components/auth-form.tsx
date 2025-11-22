
'use client';

import { useState, useEffect, useRef } from 'react';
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
import { Loader2, UploadCloud } from 'lucide-react';
import { Skeleton } from './ui/skeleton';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/auth-context';
import { addUser, findUserByAadhaar, findUserByEmail, findUserByPhone, findUserById } from '@/lib/users-db';
import { auth, storage } from '@/lib/firebase';
import { createUserWithEmailAndPassword, sendPasswordResetEmail, signInWithEmailAndPassword } from 'firebase/auth';
import { Logo } from './logo';
import { registerSellerAction } from '@/app/actions';
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { errorEmitter } from '@/lib/error-emitter';
import { FirestorePermissionError, type SecurityRuleContext } from '@/lib/errors';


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

const sellerRegisterSchema = z.object({
  businessName: z.string().min(2, "Business name is required."),
  email: z.string().email("Please enter a valid email."),
  phone: z.string().length(10, "Phone must be 10 digits."),
  licenseNumber: z.string().min(5, "A valid license number is required."),
  licenseUrl: z.string().min(1, 'License PDF is required.'),
});


const farmerLoginSchema = z.object({
  phoneNumber: z.string().min(10, "A valid phone number is required.").refine(val => val.length > 0 && /^\d{10}$/.test(val), { message: "Phone number must be 10 digits." }),
});

const companyLoginSchema = z.object({
  email: z.string().email("Please enter a valid email."),
  password: z.string().min(6, "Password is required"),
});

const sellerLoginSchema = z.object({
  email: z.string().email("Please enter a valid email."),
  password: z.string().min(6, "Password is required"),
});

type FarmerLoginData = z.infer<typeof farmerLoginSchema>;
type CompanyLoginData = z.infer<typeof companyLoginSchema>;
type SellerLoginData = z.infer<typeof sellerLoginSchema>;

type FarmerRegisterData = z.infer<typeof farmerRegisterSchema>;
type CompanyRegisterData = z.infer<typeof companyRegisterSchema>;
type SellerRegisterData = z.infer<typeof sellerRegisterSchema>;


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

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4">
                <FormField control={form.control} name="email" render={({ field }) => (
                    <FormItem><FormLabel>{T.email}</FormLabel><FormControl><Input type="email" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                 <FormField control={form.control} name="password" render={({ field }) => (
                    <FormItem><FormLabel>Password</FormLabel><FormControl><Input type="password" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <Button type="submit" className="w-full mt-4" disabled={isSubmitting}>
                    {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {T.login}
                </Button>
            </form>
        </Form>
    );
};

const SellerLoginForm = ({ onSubmit, isSubmitting, T }) => {
    const form = useForm<SellerLoginData>({
        resolver: zodResolver(sellerLoginSchema),
        defaultValues: { email: '', password: '' },
    });

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4">
                <FormField control={form.control} name="email" render={({ field }) => (
                    <FormItem><FormLabel>{T.email}</FormLabel><FormControl><Input type="email" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                 <FormField control={form.control} name="password" render={({ field }) => (
                    <FormItem><FormLabel>Password</FormLabel><FormControl><Input type="password" {...field} /></FormControl><FormMessage /></FormItem>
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

const SellerRegisterForm = ({ onSubmit, isSubmitting, T }) => {
    const form = useForm<SellerRegisterData>({
        resolver: zodResolver(sellerRegisterSchema),
        defaultValues: { businessName: '', email: '', phone: '', licenseNumber: '', licenseUrl: '' },
    });
    const [isUploading, setIsUploading] = useState(false);
    const {toast} = useToast();

    const handleLicenseUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        setIsUploading(true);
        try {
            const storageRef = ref(storage, `licenses/${Date.now()}_${file.name}`);
            const uploadTask = await uploadBytes(storageRef, file);
            const downloadURL = await getDownloadURL(uploadTask.ref);
            form.setValue('licenseUrl', downloadURL);
            toast({title: "Upload Successful", description: "License PDF has been uploaded."});
        } catch (error) {
            console.error("Error uploading license:", error);
            toast({variant: 'destructive', title: 'Upload Failed', description: 'Could not upload your license file.'});
        } finally {
            setIsUploading(false);
        }
    }


    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4">
                <FormField control={form.control} name="businessName" render={({ field }) => (
                    <FormItem><FormLabel>{T.businessName}</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="email" render={({ field }) => (
                    <FormItem><FormLabel>{T.email}</FormLabel><FormControl><Input type="email" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="phone" render={({ field }) => (
                    <FormItem><FormLabel>{T.phone}</FormLabel><FormControl><Input type="tel" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                 <FormField control={form.control} name="licenseNumber" render={({ field }) => (
                    <FormItem><FormLabel>License Number</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField
                    control={form.control}
                    name="licenseUrl"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>{T.license}</FormLabel>
                        <FormControl>
                            <Input 
                                type="file" 
                                accept="application/pdf"
                                onChange={handleLicenseUpload}
                                disabled={isUploading}
                            />
                        </FormControl>
                        {isUploading && <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin"/> Uploading...</div>}
                        {field.value && <p className="text-xs text-green-600">License uploaded successfully.</p>}
                        <FormMessage />
                        </FormItem>
                    )}
                />
                <Button type="submit" className="w-full mt-4" disabled={isSubmitting || isUploading}>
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
  const [activeTab, setActiveTab] = useState<'farmer' | 'company' | 'seller'>('farmer');
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();
  const { user, loading, login } = useAuth();
  
  const T = getUiText().auth;

  useEffect(() => {
    if (user) {
        if (user.role === 'seller' && user.status === 'pending') {
            router.replace('/seller-verification');
        } else if (user.role === 'seller') {
            router.replace('/seller-dashboard');
        }
        else {
            router.replace('/home');
        }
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
       if (error.code === 'permission-denied') {
            const permissionError = new FirestorePermissionError({
                path: 'users',
                operation: 'create',
                requestResourceData: data,
            } satisfies SecurityRuleContext);
            errorEmitter.emit('permission-error', permissionError);
        } else {
            toast({
              variant: 'destructive',
              title: T.error,
              description: error.message || T.errorCouldNotRegister,
            });
       }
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

  const handleSellerRegistration = async (data: SellerRegisterData) => {
    setIsSubmitting(true);
    try {
      const result = await registerSellerAction(data);

      if (result.success) {
        toast({
          title: 'Registration Submitted!',
          description: 'Your registration is under review. You will be notified upon approval.',
        });
        setAuthMode('login');
      } else {
        toast({ variant: 'destructive', title: 'Registration Failed', description: result.error });
      }
    } catch (error: any) {
      console.error("Seller registration error:", error);
      toast({ variant: 'destructive', title: 'Error', description: error.message || 'An unexpected error occurred.' });
    } finally {
      setIsSubmitting(false);
    }
  };


  const handleCompanyLogin = async (data: CompanyLoginData) => {
    setIsSubmitting(true);
    try {
      // For companies, password check is done by signInWithEmailAndPassword
      const userCredential = await signInWithEmailAndPassword(auth, data.email, data.password);
      const authUser = userCredential.user;

      const userProfile = await findUserById(authUser.uid);

      if (!userProfile || userProfile.role !== 'company') {
        await auth.signOut();
        toast({ variant: 'destructive', title: T.login, description: "No company account found for this email." });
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

  const handleSellerLogin = async (data: SellerLoginData) => {
    setIsSubmitting(true);
    try {
        const userCredential = await signInWithEmailAndPassword(auth, data.email, data.password);
        const authUser = userCredential.user;
        
        // After auth, fetch profile from 'sellers' collection
        const sellerProfile = await findUserById(authUser.uid, 'sellers');

        if (!sellerProfile || sellerProfile.role !== 'seller') {
            toast({ variant: 'destructive', title: T.login, description: "No seller account found for this email." });
            setIsSubmitting(false);
            return;
        }
        
        login(sellerProfile as any); // The user object from db contains the status
        
        // Redirect based on status
        if (sellerProfile.status === 'pending' || sellerProfile.status === 'needs_correction') {
            router.push('/seller-verification');
        } else if (sellerProfile.status === 'approved') {
            router.push('/seller-dashboard');
        } else {
             // Handle rejected, banned, etc.
             await auth.signOut(); // Ensure they are logged out if their status is not valid for login.
             toast({ variant: 'destructive', title: "Account Issue", description: `Your account status is: ${sellerProfile.status}. Please contact support.` });
        }
    } catch (error: any) {
         let errorMessage = T.errorInvalidCreds;
         if (error.code === 'auth/invalid-credential') errorMessage = "Invalid credentials.";
         toast({ variant: 'destructive', title: 'Login Failed', description: errorMessage });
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
        <Logo className="justify-center" textClassName="text-3xl text-card-foreground" />
        <CardDescription className="pt-2">
            {authMode === 'login' ? T.loginTitle(T[activeTab]) : T.registerTitle(T[activeTab])}
        </CardDescription>
      </CardHeader>
      <CardContent className="p-0">
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="w-full">
            <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="farmer">{T.farmer}</TabsTrigger>
                <TabsTrigger value="company">{T.company}</TabsTrigger>
                <TabsTrigger value="seller">{T.seller}</TabsTrigger>
            </TabsList>
        </Tabs>
        
        {authMode === 'login' ? (
            activeTab === 'farmer' 
                ? <FarmerLoginForm onSubmit={handleFarmerLogin} isSubmitting={isSubmitting} T={T} /> 
                : activeTab === 'company'
                ? <CompanyLoginForm onSubmit={handleCompanyLogin} isSubmitting={isSubmitting} T={T} />
                : <SellerLoginForm onSubmit={handleSellerLogin} isSubmitting={isSubmitting} T={T} />
        ) : (
            activeTab === 'farmer' 
                ? <FarmerRegisterForm onSubmit={handleFarmerRegistration} isSubmitting={isSubmitting} T={T} />
                : activeTab === 'company'
                ? <CompanyRegisterForm onSubmit={handleCompanyRegistration} isSubmitting={isSubmitting} T={T} />
                : <SellerRegisterForm onSubmit={handleSellerRegistration} isSubmitting={isSubmitting} T={T} />
        )}
        
        <Button variant="link" className="w-full mt-4" onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')}>
            {authMode === 'login' ? T.noAccount : T.hasAccount}
        </Button>
      </CardContent>
    </Card>
  );
}
