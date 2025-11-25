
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
import { getDownloadURL, ref, uploadBytesResumable } from "firebase/storage";
import { RadioGroup, RadioGroupItem } from './ui/radio-group';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { firestore } from '@/lib/firebase';
import { v4 as uuidv4 } from 'uuid';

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

type FarmerLoginData = z.infer<typeof farmerLoginSchema>;
type BusinessLoginData = z.infer<typeof businessLoginSchema>;

type FarmerRegisterData = z.infer<typeof farmerRegisterSchema>;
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

const BusinessLoginForm = ({ onSubmit, isSubmitting, T }: { onSubmit: (data: BusinessLoginData) => void, isSubmitting: boolean, T: any }) => {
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
                        <FormLabel>Password</FormLabel>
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

const FarmerRegisterForm = ({ onSubmit, isSubmitting, T }: { onSubmit: (data: FarmerRegisterData) => void, isSubmitting: boolean, T: any }) => {
    const form = useForm<FarmerRegisterData>({
        resolver: zodResolver(farmerRegisterSchema),
        // leave landSizeAcres blank so user must enter it (coerce will convert on submit)
        defaultValues: {
            name: '',
            aadhaarNumber: '',
            phoneNumber: '',
            address: '',
            city: '',
            state: '',
            pincode: '',
            landSizeAcres: '' as any,
        },
    });

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4">
                <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                       <FormItem>
                           <FormLabel>{T.fullName}</FormLabel>
                           <FormControl>
                               <Input {...field} placeholder={T.fullNamePlaceholder ?? 'e.g. Raju Kumar'} />
                           </FormControl>
                           <FormMessage />
                       </FormItem>
                   )}
                />

               <FormField
                    control={form.control}
                    name="aadhaarNumber"
                    render={({ field }) => (
                       <FormItem>
                           <FormLabel>{T.aadhaar}</FormLabel>
                           <FormControl>
                               {/* use text to preserve leading zeros; inputMode numeric for mobile keypad */}
                               <Input
                                   type="text"
                                   inputMode="numeric"
                                   maxLength={12}
                                   {...field}
                                   placeholder={T.aadhaarPlaceholder ?? '123412341234'}
                               />
                           </FormControl>
                           <FormMessage />
                       </FormItem>
                   )}
                />

               <FormField
                    control={form.control}
                    name="phoneNumber"
                    render={({ field }) => (
                       <FormItem>
                           <FormLabel>{T.phone}</FormLabel>
                           <FormControl>
                               <Input
                                   type="tel"
                                   inputMode="numeric"
                                   maxLength={10}
                                   {...field}
                                   placeholder={T.phonePlaceholder ?? '9876543210'}
                               />
                           </FormControl>
                           <FormMessage />
                       </FormItem>
                   )}
                />

               <FormField
                    control={form.control}
                    name="address"
                    render={({ field }) => (
                       <FormItem>
                           <FormLabel>{T.address}</FormLabel>
                           <FormControl>
                               <Input {...field} placeholder={T.addressPlaceholder ?? 'House no, street, landmark'} />
                           </FormControl>
                           <FormMessage />
                       </FormItem>
                   )}
                />

               <div className="grid grid-cols-2 gap-4">
                   <FormField
                        control={form.control}
                        name="city"
                        render={({ field }) => (
                           <FormItem>
                               <FormLabel>{T.city}</FormLabel>
                               <FormControl>
                                   <Input {...field} placeholder={T.cityPlaceholder ?? 'e.g. Mysuru'} />
                               </FormControl>
                               <FormMessage />
                           </FormItem>
                       )}
                    />
                   <FormField
                        control={form.control}
                        name="state"
                        render={({ field }) => (
                           <FormItem>
                               <FormLabel>{T.state}</FormLabel>
                               <FormControl>
                                   <Input {...field} placeholder={T.statePlaceholder ?? 'e.g. Karnataka'} />
                               </FormControl>
                               <FormMessage />
                           </FormItem>
                       )}
                    />
               </div>

               <div className="grid grid-cols-2 gap-4">
                   <FormField
                        control={form.control}
                        name="pincode"
                        render={({ field }) => (
                           <FormItem>
                               <FormLabel>{T.pincode}</FormLabel>
                               <FormControl>
                                   {/* text + inputMode to preserve leading zeros */}
                                   <Input
                                       type="text"
                                       inputMode="numeric"
                                       maxLength={6}
                                       {...field}
                                       placeholder={T.pincodePlaceholder ?? '560001'}
                                   />
                               </FormControl>
                               <FormMessage />
                           </FormItem>
                       )}
                    />
                   <FormField
                        control={form.control}
                        name="landSizeAcres"
                        render={({ field }) => (
                           <FormItem>
                               <FormLabel>{T.landSize}</FormLabel>
                               <FormControl>
                                   <Input
                                       type="number"
                                       step="0.1"
                                       {...field}
                                       placeholder={T.landSizePlaceholder ?? 'e.g. 0.5'}
                                   />
                               </FormControl>
                               <FormMessage />
                           </FormItem>
                       )}
                    />
               </div>

                <Button type="submit" className="w-full mt-4" disabled={isSubmitting}>
                    {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : T.register}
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
        
        // Optimistically set a placeholder URL
        const placeholderUrl = `gs://${storage.app.options.storageBucket}/licenses/pending/${uniqueFileName}`;
        form.setValue('licenseUrl', placeholderUrl, { shouldValidate: true });
        toast({title: "Upload Started", description: "Your license is uploading in the background."});
        setIsUploading(false); // Allow form submission immediately

        uploadTask.on('state_changed',
            (snapshot) => {
                // Optional: handle progress
            },
            (error) => {
                console.error("Error uploading license:", error);
                toast({variant: 'destructive', title: 'Upload Failed', description: error.message || 'Could not upload your license file.'});
                // Clear the optimistic URL on failure
                if (form.getValues('licenseUrl') === placeholderUrl) {
                    form.setValue('licenseUrl', '', { shouldValidate: true });
                }
            },
            () => {
                // The upload is complete, but we don't need to block the user.
                // The final URL is already determined. The gs:// URL works for server-side access.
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



export function AuthForm() {
  const { getUiText } = useLanguage();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<'farmer' | 'business'>('farmer');
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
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

  const handleBusinessRegistration = async (data: BusinessRegisterData) => {
    setIsSubmitting(true);
    try {
      const emailExists = await findUserByEmail(data.email);
      if (emailExists) {
        toast({ variant: 'destructive', title: T.error, description: T.errorEmailExists });
        setIsSubmitting(false);
        return;
      }

      if (data.role === 'seller' && !data.licenseUrl) {
          toast({ variant: 'destructive', title: T.error, description: 'Please upload a license PDF to register as a seller.' });
          setIsSubmitting(false);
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

      // Check 'users' collection first (for companies)
      let userProfile = await findUserById(authUser.uid, 'users');

      // If not found, check 'sellers' collection
      if (!userProfile) {
          userProfile = await findUserById(authUser.uid, 'sellers');
      }

      if (!userProfile || (userProfile.role !== 'company' && userProfile.role !== 'seller')) {
        await auth.signOut();
        toast({ variant: 'destructive', title: T.login, description: "No business account found for this email." });
        setIsSubmitting(false);
        return;
      }
      
      login(userProfile as any);
      toast({ title: T.loginSuccess, description: T.loginSuccessDesc });
      // The useEffect hook will handle redirection based on role and status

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
        <Logo className="justify-center" textClassName="text-3xl text-card-foreground" />
        <CardDescription className="pt-2">
            {authMode === 'login' ? T.loginTitle(T[activeTab] || 'Business') : T.registerTitle(T[activeTab] || 'Business')}
        </CardDescription>
      </CardHeader>
      <CardContent className="p-0">
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="w-full">
            <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="farmer">{T.farmer}</TabsTrigger>
                <TabsTrigger value="business">Business</TabsTrigger>
            </TabsList>
        </Tabs>
        
        {authMode === 'login' ? (
            activeTab === 'farmer' 
                ? <FarmerLoginForm onSubmit={handleFarmerLogin} isSubmitting={isSubmitting} T={T} /> 
                : <BusinessLoginForm onSubmit={handleBusinessLogin} isSubmitting={isSubmitting} T={T} />
        ) : (
            activeTab === 'farmer' 
                ? <FarmerRegisterForm onSubmit={handleFarmerRegistration} isSubmitting={isSubmitting} T={T} />
                : <BusinessRegisterForm onSubmit={handleBusinessRegistration} isSubmitting={isSubmitting} T={T} />
        )}
        
        <Button variant="link" className="w-full mt-4" onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')}>
            {authMode === 'login' ? T.noAccount : T.hasAccount}
        </Button>
      </CardContent>
    </Card>
  );
}
