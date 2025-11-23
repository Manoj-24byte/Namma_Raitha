

'use client';

import { useState, useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Fingerprint, Languages, Lock, Moon, Palette, Pencil, Sun, User, Building, MapPin, Loader2, Camera, AlertTriangle } from 'lucide-react';
import { Switch } from './ui/switch';
import { Label } from './ui/label';
import { Skeleton } from './ui/skeleton';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose, DialogTrigger } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from './ui/input';
import { useToast } from '@/hooks/use-toast';
import { useTheme } from 'next-themes';
import { useLanguage, type Language } from '@/context/language-context';
import { useAuth } from '@/context/auth-context';
import { updateUserAction } from '@/app/actions';
import { auth } from '@/lib/firebase';
import { sendPasswordResetEmail } from 'firebase/auth';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Alert, AlertTitle, AlertDescription } from './ui/alert';


const farmerEditSchema = z.object({
    name: z.string().min(1, "Name is required"),
    phoneNumber: z.string().min(10, "Phone number is required"),
    address: z.string().min(1, "Address is required"),
    city: z.string().min(1, "City is required"),
    state: z.string().min(1, "State is required"),
    pincode: z.string().length(6, "Pincode must be 6 digits"),
});

const companyEditSchema = z.object({
    companyName: z.string().min(1, "Company name is required"),
    email: z.string().email(),
});

const sellerEditSchema = z.object({
    businessName: z.string().min(1, "Business name is required"),
    phone: z.string().optional(),
    licenseNumber: z.string().optional(),
    // We don't require re-uploading license unless they want to
    licenseUrl: z.string().optional(),
})

export function UserProfile() {
    const { user, loading, updateUser } = useAuth();
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const { toast } = useToast();
    const { theme, setTheme } = useTheme();
    const { language, setLanguage, getUiText } = useLanguage();
    const T = getUiText();
    const avatarInputRef = useRef<HTMLInputElement>(null);
    const [isUploading, setIsUploading] = useState(false);

    const formSchema = user?.role === 'farmer' 
        ? farmerEditSchema 
        : (user?.role === 'seller' ? sellerEditSchema : companyEditSchema);

    const form = useForm({
        resolver: zodResolver(formSchema as any), // Use any to bypass schema type mismatch at compile time
    });
    
    useEffect(() => {
        if (user) {
             form.reset(
                user.role === 'farmer' ? {
                    name: user.name,
                    phoneNumber: user.phoneNumber,
                    address: user.address,
                    city: user.city,
                    state: user.state,
                    pincode: user.pincode
                } : user.role === 'seller' ? {
                    businessName: user.businessName,
                    phone: user.phone,
                    licenseNumber: user.licenseNumber,
                    licenseUrl: user.licenseUrl,
                } : {
                    companyName: user.companyName,
                    email: user.email
                }
            );
        }
    }, [user, form]);


    const handleUpdateProfile = async (data: any) => {
        if (!user) return;

        let dataToUpdate = { ...data };
        
        // For sellers, if they are correcting info, reset their status to pending.
        if (user.role === 'seller' && user.status === 'needs_correction') {
            dataToUpdate.status = 'pending';
        }
        
        const result = await updateUserAction(user.id, dataToUpdate);

        if (result.success && result.data) {
            updateUser(result.data); // Update context/local storage
            setIsDialogOpen(false);
            toast({
                title: 'Profile Updated',
                description: user.status === 'needs_correction' ? 'Your information has been re-submitted for verification.' : 'Your profile information has been successfully updated.',
            });
        } else {
             toast({
                variant: 'destructive',
                title: 'Update Failed',
                description: result.error || 'Could not update your profile.',
            });
        }
    }

    const handleAvatarChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file || !user) return;

        setIsUploading(true);

        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = async () => {
            const avatarDataUri = reader.result as string;
            const result = await updateUserAction(user.id, { avatarUrl: avatarDataUri });
            if (result.success && result.data) {
                updateUser(result.data);
                toast({
                    title: 'Avatar Updated',
                    description: 'Your profile photo has been changed.',
                });
            } else {
                 toast({
                    variant: 'destructive',
                    title: 'Upload Failed',
                    description: result.error || 'Could not update your avatar.',
                });
            }
            setIsUploading(false);
        };
         reader.onerror = () => {
            toast({ variant: 'destructive', title: 'Error', description: 'Failed to read file.'});
            setIsUploading(false);
        }
    };
    
    const handleChangePassword = async () => {
        if (!user || !user.email) return;
        try {
            await sendPasswordResetEmail(auth, user.email);
            toast({
                title: 'Password Reset Email Sent',
                description: `A password reset link has been sent to ${user.email}.`,
            });
        } catch (error: any) {
             toast({
                variant: 'destructive',
                title: 'Error',
                description: 'Failed to send password reset email. Please try again later.',
            });
        }
    }


    if (loading || !user) {
        return (
             <div className="space-y-8">
                <div className="flex flex-col sm:flex-row items-center gap-6">
                    <Skeleton className="h-24 w-24 rounded-full" />
                    <div className="space-y-2">
                        <Skeleton className="h-8 w-48" />
                        <Skeleton className="h-6 w-32" />
                    </div>
                </div>
                 <Separator />
                 <Card>
                    <CardHeader><CardTitle>Loading Profile...</CardTitle></CardHeader>
                    <CardContent className="space-y-4">
                        <Skeleton className="h-20 w-full" />
                        <Skeleton className="h-20 w-full" />
                    </CardContent>
                 </Card>
             </div>
        )
    }

  const renderFarmerEditForm = () => (
     <div className="space-y-4">
        <FormField control={form.control} name="name" render={({ field }) => (
            <FormItem><FormLabel>Full Name</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
        )} />
        <FormField control={form.control} name="phoneNumber" render={({ field }) => (
            <FormItem><FormLabel>WhatsApp Phone Number</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
        )} />
        <FormField control={form.control} name="address" render={({ field }) => (
            <FormItem><FormLabel>Address</FormLabel><FormControl><Input {...field} placeholder="Street, Village/Town" /></FormControl><FormMessage /></FormItem>
        )} />
        <div className="grid grid-cols-2 gap-4">
            <FormField control={form.control} name="city" render={({ field }) => (
                <FormItem><FormLabel>City</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
            )} />
            <FormField control={form.control} name="state" render={({ field }) => (
                <FormItem><FormLabel>State</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
            )} />
        </div>
         <FormField control={form.control} name="pincode" render={({ field }) => (
            <FormItem><FormLabel>Pincode</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
         )} />
    </div>
  );

  const renderCompanyEditForm = () => (
    <div className="space-y-4">
        <FormField control={form.control} name="companyName" render={({ field }) => (
            <FormItem><FormLabel>Company Name</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
        )} />
        <FormField control={form.control} name="email" render={({ field }) => (
            <FormItem><FormLabel>Email</FormLabel><FormControl><Input type="email" {...field} /></FormControl><FormMessage /></FormItem>
        )} />
    </div>
  );
  
  const renderSellerEditForm = () => (
    <div className="space-y-4">
        <FormField control={form.control} name="businessName" render={({ field }) => (
            <FormItem><FormLabel>Business Name</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
        )} />
        <FormField control={form.control} name="phone" render={({ field }) => (
            <FormItem><FormLabel>Phone Number</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
        )} />
         <FormField control={form.control} name="licenseNumber" render={({ field }) => (
            <FormItem><FormLabel>License Number</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
        )} />
        <FormField control={form.control} name="licenseUrl" render={({ field }) => (
             <FormItem>
                <FormLabel>Re-upload License (Optional)</FormLabel>
                <FormControl>
                    <Input type="file" accept="application/pdf" onChange={() => { /* Handle file upload */}} />
                </FormControl>
                <FormDescription>Only upload a new file if you need to correct the previous one.</FormDescription>
                <FormMessage />
            </FormItem>
        )} />
    </div>
  );


  return (
    <div className="space-y-8">
      {/* Profile Header */}
      <div className="flex flex-col sm:flex-row items-center gap-6">
        <div className="relative group">
            <Avatar className="h-24 w-24">
                <AvatarImage src={user.avatarUrl} alt={user.name} />
                <AvatarFallback>{(user.name || user.companyName || user.businessName)?.charAt(0)}</AvatarFallback>
            </Avatar>
            <Button 
                variant="outline"
                size="icon"
                className="absolute bottom-0 right-0 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                onClick={() => avatarInputRef.current?.click()}
                disabled={isUploading}
            >
                {isUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
            </Button>
            <Input 
                type="file" 
                ref={avatarInputRef} 
                className="hidden" 
                accept="image/*" 
                onChange={handleAvatarChange}
                disabled={isUploading}
            />
        </div>
        <div className="text-center sm:text-left">
          <h1 className="text-3xl font-bold">{user.name || user.companyName || user.businessName}</h1>
          <p className="text-muted-foreground capitalize flex items-center gap-2">
            {user.role === 'farmer' ? <User className="h-4 w-4" /> : <Building className="h-4 w-4" />}
            {user.role}
          </p>
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
                <Button variant="outline" className="sm:ml-auto">
                    <Pencil className="mr-2 h-4 w-4" />
                    Edit Profile
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Edit Profile</DialogTitle>
                    <DialogDescription>
                        Make changes to your profile here. Click save when you're done.
                    </DialogDescription>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(handleUpdateProfile)} className="space-y-4 py-4">
                        {user.role === 'farmer' && renderFarmerEditForm()}
                        {user.role === 'company' && renderCompanyEditForm()}
                        {user.role === 'seller' && renderSellerEditForm()}
                        
                        <DialogFooter>
                            <DialogClose asChild>
                                <Button type="button" variant="ghost">Cancel</Button>
                            </DialogClose>
                            <Button type="submit" disabled={form.formState.isSubmitting}>
                                {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Save Changes
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
      </div>

       {user.role === 'seller' && user.status === 'needs_correction' && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Action Required</AlertTitle>
          <AlertDescription>
            Your seller application needs correction. Reason: "{user.rejectionReason || 'No reason provided.'}" Please edit your profile and re-submit. Your account will be re-verified.
          </AlertDescription>
        </Alert>
      )}

      <Separator />

      <div className="grid md:grid-cols-3 gap-8">
        {/* Left Column: Personal Details */}
        <div className="md:col-span-1 space-y-6">
           <Card>
            <CardHeader>
              <CardTitle>Personal Details</CardTitle>
              <CardDescription>Your personal information.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
                <div>
                    <Label className="text-xs text-muted-foreground">
                        {user.role === 'farmer' ? 'Full Name' : (user.role === 'seller' ? 'Business Name' : 'Company Name')}
                    </Label>
                    <p>{user.name || user.companyName || user.businessName}</p>
                </div>
                {user.email && (
                     <div>
                        <Label className="text-xs text-muted-foreground">Email</Label>
                        <p>{user.email}</p>
                    </div>
                )}
                 {user.phoneNumber && (
                     <div>
                        <Label className="text-xs text-muted-foreground">Phone</Label>
                        <p>{user.phoneNumber}</p>
                    </div>
                )}
                 {user.phone && ( // For seller
                     <div>
                        <Label className="text-xs text-muted-foreground">Phone</Label>
                        <p>{user.phone}</p>
                    </div>
                )}
                {user.address && user.city && (
                     <div>
                        <Label className="text-xs text-muted-foreground">Location</Label>
                        <p>{user.address}, {user.city}, {user.state}</p>
                    </div>
                )}
                 {user.role === 'seller' && (
                    <>
                         <div>
                            <Label className="text-xs text-muted-foreground">License Number</Label>
                            <p>{user.licenseNumber}</p>
                        </div>
                        <div>
                            <Label className="text-xs text-muted-foreground">Verification Status</Label>
                             <p className="capitalize">{user.status}</p>
                        </div>
                    </>
                 )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Settings & Security */}
        <div className="md:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Settings</CardTitle>
              <CardDescription>Manage your app preferences.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <Label htmlFor="theme-switch" className="flex items-center gap-3">
                  <Palette className="h-5 w-5 text-muted-foreground" />
                  <span>Theme</span>
                </Label>
                <div className='flex items-center gap-2'>
                    <Sun className="h-5 w-5" />
                    <Switch
                        id="theme-switch"
                        checked={theme === 'dark'}
                        onCheckedChange={(checked) => setTheme(checked ? 'dark' : 'light')}
                    />
                    <Moon className="h-5 w-5" />
                </div>
              </div>
              <div className="flex items-center justify-between">
                <Label className="flex items-center gap-3">
                  <Languages className="h-5 w-5 text-muted-foreground" />
                  <span>Language</span>
                </Label>
                 <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="outline">
                            {language.toUpperCase()}
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                        <DropdownMenuRadioGroup value={language} onValueChange={(value) => setLanguage(value as Language)}>
                            <DropdownMenuRadioItem value="en">English</DropdownMenuRadioItem>
                            <DropdownMenuRadioItem value="kn">ಕನ್ನಡ (Kannada)</DropdownMenuRadioItem>
                            <DropdownMenuRadioItem value="hi">हिन्दी (Hindi)</DropdownMenuRadioItem>
                            <DropdownMenuRadioItem value="ta">தமிழ் (Tamil)</DropdownMenuRadioItem>
                            <DropdownMenuRadioItem value="te">తెలుగు (Telugu)</DropdownMenuRadioItem>
                            <DropdownMenuRadioItem value="mr">मराठी (Marathi)</DropdownMenuRadioItem>
                            <DropdownMenuRadioItem value="bn">বাংলা (Bengali)</DropdownMenuRadioItem>
                        </DropdownMenuRadioGroup>
                    </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </CardContent>
          </Card>
           <Card>
            <CardHeader>
              <CardTitle>Security</CardTitle>
              <CardDescription>Manage your account security.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                 <Label htmlFor="biometric-switch" className="flex items-center gap-3">
                  <Fingerprint className="h-5 w-5 text-muted-foreground" />
                  <span>Enable Biometric Login</span>
                </Label>
                <Switch id="biometric-switch" />
              </div>
               <Separator />
               {(user.role === 'company' || user.role === 'seller') && (
                <Button variant="outline" onClick={handleChangePassword}>
                    <Lock className="mr-2 h-4 w-4" />
                    Change Password
                </Button>
               )}
            </CardContent>
          </Card>
           <Card>
            <CardHeader>
              <CardTitle>About</CardTitle>
            </CardHeader>
            <CardContent>
                <p className="text-sm text-muted-foreground">Namma Raitha App v1.0.0</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
