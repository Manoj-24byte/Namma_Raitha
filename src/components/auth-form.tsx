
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
import { Loader2, UploadCloud, ArrowLeft } from 'lucide-react';
import { Skeleton } from './ui/skeleton';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/auth-context';
import { addUser, findUserByAadhaar, findUserByEmail, findUserByPhone, findUserById } from '@/lib/users-db';
import { auth, storage } from '@/lib/firebase';
import { createUserWithEmailAndPassword, sendPasswordResetEmail, signInWithEmailAndPassword } from 'firebase/auth';
import { Logo } from './logo';
import { getDownloadURL, ref, uploadBytesResumable } from "firebase/storage";
import { RadioGroup, RadioGroupItem } from './ui/radio-group';
import { v4 as uuidv4 } from 'uuid';
import { FarmerRegisterForm, farmerRegisterSchema, type FarmerRegisterData } from './farmer-register-form';


const businessRegisterSchema = z.object({
  role: z.enum(['company', 'seller'], { required_error: 'You must select a role.' }),
  name: z.string().min(2, "Name is required."),
  email: z.string().email("Please enter a valid email."),
  password: z.string().min(6, "Password must be at least 6 characters."),
  confirmPassword: z.string(),
  phone: z.string().optional(),
  licenseNumber: z.string().optional(),
  licenseUrl: z.string().optional(),
}).refine(data => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],
}).refine(data => data.role !== 'seller' || (data.licenseNumber && data.licenseNumber.length >= 5), {
    message: "A valid license number is required for sellers.",
    path: ["licenseNumber"],
});


const farmerLoginSchema = z.object({
  phoneNumber: z.string().min(10, "A valid phone number is required.").refine(val => val.length > 0 && /^\d{10}$/.test(val), { message: "Phone number must be 10 digits." }),
});

const businessLoginSchema = z.object({
  email: z.string().email("Please enter a valid email."),
  password: z.string().min(6, "Password is required"),
});

const forgotPasswordSchema = z.object({
  email: z.string().email("Please enter a valid email."),
});

type FarmerLoginData = z.infer<typeof farmerLoginSchema>;
type BusinessLoginData = z.infer<typeof businessLoginSchema>;
type ForgotPasswordData = z.infer<typeof forgotPasswordSchema>;
type BusinessRegisterData = z.infer<typeof businessRegisterSchema>;


const FarmerLoginForm = ({ onSubmit, isSubmitting, T }: { onSubmit: (data: FarmerLoginData) => void, isSubmitting: boolean, T: any }) => {
    const form = useForm<FarmerLoginData>({
        resolver: zodResolver(farmerLoginSchema),
        defaultValues: { phoneNumber: '' },
    });
    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4">
                <FormField control={form.control} name="phoneNumber" render={({ field }) => (
                    <FormItem>
                        <FormLabel>{T.phone}</FormLabel>
                        <FormControl>
                            <Input type="tel" {...field} />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                )} />
                <Button type="submit" className="w-full mt-4" disabled={isSubmitting}>
                    {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : T.login}
                </Button>
            </form>
        </Form>
    );
};

const BusinessLoginForm = ({ onSubmit, isSubmitting, onForgotPasswordClick, T }: { onSubmit: (data: BusinessLoginData) => void, isSubmitting: boolean, onForgotPasswordClick: () => void, T: any }) => {
    const form = useForm<BusinessLoginData>({
        resolver: zodResolver(businessLoginSchema),
        defaultValues: { email: '', password: '' },
    });

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4">
                <FormField control={form.control} name="email" render={({ field }) => (
                    <FormItem>
                        <FormLabel>{T.email}</FormLabel>
                        <FormControl>
                            <Input type="email" {...field} />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                )} />
                 <FormField control={form.control} name="password" render={({ field }) => (
                    <FormItem>
                        <div className="flex justify-between items-center">
                            <FormLabel>Password</FormLabel>
                            <Button type="button" variant="link" className="h-auto p-0 text-xs" onClick={onForgotPasswordClick}>
                                Forgot Password?
                            </Button>
                        </div>
                        <FormControl>
                            <Input type="password" {...field} />
                        </FormControl>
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


const BusinessRegisterForm = ({ onSubmit, isSubmitting, T }: { onSubmit: (data: BusinessRegisterData) => void, isSubmitting: boolean, T: any }) => {
    const form = useForm<BusinessRegisterData>({
        resolver: zodResolver(businessRegisterSchema),
        defaultValues: { role: 'company', name: '', email: '', password: '', confirmPassword: '', phone: '', licenseNumber: '', licenseUrl: '' },
    });
    const [isUploading, setIsUploading] = useState(false);
    const {toast} = useToast();
    const role = form.watch('role');

    const handleLicenseUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        setIsUploading(true);
        const uniqueFileName = `${uuidv4()}-${file.name}`;
        const storageRef = ref(storage, `licenses/pending/${uniqueFileName}`);
        
        const uploadTask = uploadBytesResumable(storageRef, file);
        
        const placeholderUrl = `gs://${storage.app.options.storageBucket}/licenses/pending/${uniqueFileName}`;
        form.setValue('licenseUrl', placeholderUrl, { shouldValidate: true });
        toast({title: "Upload Started", description: "Your license is uploading in the background."});
        setIsUploading(false); // Allow form submission immediately

        uploadTask.on('state_changed',
            (snapshot) => {},
            (error) => {
                console.error("Error uploading license:", error);
                toast({variant: 'destructive', title: 'Upload Failed', description: error.message || 'Could not upload your license file.'});
                if (form.getValues('licenseUrl') === placeholderUrl) {
                    form.setValue('licenseUrl', '', { shouldValidate: true });
                }
            },
            () => {
                console.log("Upload of " + uniqueFileName + " complete.");
            }
        );
    }


    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4">
                 <FormField
                    control={form.control}
                    name="role"
                    render={({ field }) => (
                        <FormItem className="space-y-3">
                        <FormLabel>Register as a...</FormLabel>
                        <FormControl>
                            <RadioGroup
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                            className="flex space-x-4"
                            >
                            <FormItem className="flex items-center space-x-2 space-y-0">
                                <FormControl>
                                <RadioGroupItem value="company" />
                                </FormControl>
                                <FormLabel className="font-normal">
                                {T.company}
                                </FormLabel>
                            </FormItem>
                            <FormItem className="flex items-center space-x-2 space-y-0">
                                <FormControl>
                                <RadioGroupItem value="seller" />
                                </FormControl>
                                <FormLabel className="font-normal">
                                {T.seller}
                                </FormLabel>
                            </FormItem>
                            </RadioGroup>
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                    />
                <FormField control={form.control} name="name" render={({ field }) => (
                    <FormItem>
                        <FormLabel>{role === 'company' ? T.companyName : T.businessName}</FormLabel>
                        <FormControl>
                            <Input {...field} />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                )} />
                <FormField control={form.control} name="email" render={({ field }) => (
                    <FormItem>
                        <FormLabel>{T.email}</FormLabel>
                        <FormControl>
                            <Input type="email" {...field} />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                )} />
                <FormField control={form.control} name="password" render={({ field }) => (
                    <FormItem>
                        <FormLabel>Password</FormLabel>
                        <FormControl>
                            <Input type="password" {...field} />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                )} />
                <FormField control={form.control} name="confirmPassword" render={({ field }) => (
                    <FormItem>
                        <FormLabel>Confirm Password</FormLabel>
                        <FormControl>
                            <Input type="password" {...field} />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                )} />
                
                {role === 'seller' && (
                    <>
                         <FormField control={form.control} name="phone" render={({ field }) => (
                            <FormItem>
                                <FormLabel>{T.phone}</FormLabel>
                                <FormControl>
                                    <Input type="tel" {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )} />
                        <FormField control={form.control} name="licenseNumber" render={({ field }) => (
                            <FormItem>
                                <FormLabel>License Number</FormLabel>
                                <FormControl>
                                    <Input {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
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
                                {field.value && !isUploading && <p className="text-xs text-green-600">License upload started.</p>}
                                <FormMessage />
                                </FormItem>
                            )}
                        />
                    </>
                )}

                <Button type="submit" className="w-full mt-4" disabled={isSubmitting || isUploading}>
                    {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {T.register}
                </Button>
            </form>
        </Form>
    );
};

const ForgotPasswordForm = ({ onSubmit, onBack, isSubmitting }: { onSubmit: (data: ForgotPasswordData) => void, onBack: () => void, isSubmitting: boolean }) => {
    const form = useForm<ForgotPasswordData>({
        resolver: zodResolver(forgotPasswordSchema),
        defaultValues: { email: '' },
    });

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4">
                <FormField control={form.control} name="email" render={({ field }) => (
                    <FormItem>
                        <FormLabel>Email</FormLabel>
                        <FormControl>
                            <Input type="email" {...field} placeholder="Enter your registered email" />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                )} />
                <Button type="submit" className="w-full" disabled={isSubmitting}>
                    {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Send Reset Link
                </Button>
                 <Button type="button" variant="link" className="w-full" onClick={onBack}>
                    <ArrowLeft className="mr-2 h-4 w-4" /> Back to Login
                </Button>
            </form>
        </Form>
    );
};


export function AuthForm() {
  const { getUiText } = useLanguage();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<'farmer' | 'business'>('farmer');
  const [authMode, setAuthMode] = useState<'login' | 'register' | 'forgotPassword'>('login');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();
  const { user, loading, login } = useAuth();
  
  const T = getUiText().auth;

  useEffect(() => {
    if (user) {
        if (user.role === 'seller' && (user.status === 'pending' || user.status === 'needs_correction')) {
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
            return;
        }

        const phoneExists = await findUserByPhone(data.phoneNumber);
        if (phoneExists) {
            toast({ variant: 'destructive', title: T.error, description: T.errorPhoneExists });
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

  const handleBusinessRegistration = async (data: BusinessRegisterData) => {
    setIsSubmitting(true);
    try {
      const emailExists = await findUserByEmail(data.email);
      if (emailExists) {
        toast({ variant: 'destructive', title: T.error, description: T.errorEmailExists });
        return;
      }

      if (data.role === 'seller' && !data.licenseUrl) {
          toast({ variant: 'destructive', title: T.error, description: 'Please upload a license PDF to register as a seller.' });
          return;
      }

      const userCredential = await createUserWithEmailAndPassword(auth, data.email, data.password);
      const authUser = userCredential.user;

      let dbData: any;
      if (data.role === 'company') {
        dbData = {
          id: authUser.uid,
          role: 'company',
          companyName: data.name,
          email: data.email,
        };
        await addUser(dbData, 'users');
      } else { // Seller
        dbData = {
          id: authUser.uid,
          role: 'seller',
          businessName: data.name,
          email: data.email,
          phone: data.phone,
          licenseNumber: data.licenseNumber,
          licenseUrl: data.licenseUrl,
          status: 'pending',
          verificationAttempts: 0,
        };
        await addUser(dbData, 'sellers');
      }
      
      toast({ title: T.regSuccess, description: T.regSuccessDesc });
      setAuthMode('login');

    } catch (error: any) {
        toast({
            variant: 'destructive',
            title: T.error,
            description: error.message || T.errorCouldNotRegister,
        });
    } finally {
        setIsSubmitting(false);
    }
  };


  const handleBusinessLogin = async (data: BusinessLoginData) => {
    setIsSubmitting(true);
    try {
      const userCredential = await signInWithEmailAndPassword(auth, data.email, data.password);
      const authUser = userCredential.user;

      let userProfile = await findUserById(authUser.uid, 'users');
      if (!userProfile) {
          userProfile = await findUserById(authUser.uid, 'sellers');
      }

      if (!userProfile || (userProfile.role !== 'company' && userProfile.role !== 'seller')) {
        await auth.signOut();
        toast({ variant: 'destructive', title: T.login, description: "No business account found for this email." });
        return;
      }
      
      login(userProfile as any);
      toast({ title: T.loginSuccess, description: T.loginSuccessDesc });

    } catch (error: any) {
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

  const handleForgotPassword = async (data: ForgotPasswordData) => {
    setIsSubmitting(true);
    try {
        const userExists = await findUserByEmail(data.email);
        if (userExists) {
            await sendPasswordResetEmail(auth, data.email);
            toast({
                title: 'Password Reset Email Sent',
                description: 'A password reset link has been sent to your email address. Please check your inbox.',
            });
            setAuthMode('login');
        } else {
            toast({
                variant: 'destructive',
                title: 'User Not Found',
                description: 'No account found with this email. Please check the email address or register for a new account.',
            });
        }
    } catch (error: any) {
        toast({
            variant: 'destructive',
            title: 'Error',
            description: 'Failed to send password reset email. Please try again later.',
        });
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

  const getTitle = () => {
    if (authMode === 'forgotPassword') return 'Reset Your Password';
    if (authMode === 'login') return T.loginTitle(activeTab === 'farmer' ? T.farmer : 'Business');
    return T.registerTitle(activeTab === 'farmer' ? T.farmer : 'Business');
  }
  
  return (
    <Card className="bg-transparent border-0 shadow-none">
      <CardHeader className="text-center p-0 mb-6">
        <Logo className="justify-center" textClassName="text-3xl text-card-foreground" />
        <CardDescription className="pt-2">
            {getTitle()}
        </CardDescription>
      </CardHeader>
      <CardContent className="p-0">
        {authMode === 'forgotPassword' ? (
             <ForgotPasswordForm onSubmit={handleForgotPassword} onBack={() => setAuthMode('login')} isSubmitting={isSubmitting} />
        ) : (
            <>
                <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="w-full">
                    <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="farmer">{T.farmer}</TabsTrigger>
                        <TabsTrigger value="business">Business</TabsTrigger>
                    </TabsList>
                </Tabs>
                
                {authMode === 'login' ? (
                    activeTab === 'farmer' 
                        ? <FarmerLoginForm onSubmit={handleFarmerLogin} isSubmitting={isSubmitting} T={T} /> 
                        : <BusinessLoginForm onSubmit={handleBusinessLogin} isSubmitting={isSubmitting} onForgotPasswordClick={() => setAuthMode('forgotPassword')} T={T} />
                ) : (
                    activeTab === 'farmer' 
                        ? <FarmerRegisterForm onSubmit={handleFarmerRegistration} isSubmitting={isSubmitting} T={T} />
                        : <BusinessRegisterForm onSubmit={handleBusinessRegistration} isSubmitting={isSubmitting} T={T} />
                )}
                
                <Button variant="link" className="w-full mt-4" onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')}>
                    {authMode === 'login' ? T.noAccount : T.hasAccount}
                </Button>
            </>
        )}
      </CardContent>
    </Card>
  );
}

    