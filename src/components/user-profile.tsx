
'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Fingerprint, Languages, Lock, Moon, Palette, Pencil, Sun, User, Building, MapPin, Loader2 } from 'lucide-react';
import { Switch } from './ui/switch';
import { Label } from './ui/label';
import { Skeleton } from './ui/skeleton';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose, DialogTrigger } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from './ui/input';
import { useToast } from '@/hooks/use-toast';
import { useTheme } from 'next-themes';
import { useLanguage } from '@/context/language-context';


interface UserData {
    name: string;
    email: string;
    role: 'farmer' | 'company';
    city?: string;
    state?: string;
    address?: string;
    avatar?: string;
    // Add all fields from register schemas to be safe
    aadhaarNumber?: string;
    phoneNumber?: string;
    pincode?: string;
    landSizeAcres?: number;
    companyName?: string;
}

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

export function UserProfile() {
    const [user, setUser] = useState<UserData | null>(null);
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const { toast } = useToast();
    const { theme, setTheme } = useTheme();
    const { language, toggleLanguage, getUiText } = useLanguage();
    const T = getUiText();

    const formSchema = user?.role === 'farmer' ? farmerEditSchema : companyEditSchema;

    const form = useForm({
        resolver: zodResolver(formSchema),
    });

    const loadUser = () => {
        const storedUser = localStorage.getItem('loggedInUser');
        if (storedUser) {
            const parsedUser = JSON.parse(storedUser);
            const userData = {
                name: parsedUser.name || parsedUser.companyName,
                email: parsedUser.email,
                role: parsedUser.role,
                city: parsedUser.city,
                state: parsedUser.state,
                address: parsedUser.address,
                aadhaarNumber: parsedUser.aadhaarNumber,
                phoneNumber: parsedUser.phoneNumber,
                pincode: parsedUser.pincode,
                landSizeAcres: parsedUser.landSizeAcres,
                companyName: parsedUser.companyName,
                avatar: `https://github.com/shadcn.png` // Mock avatar
            };
            setUser(userData);
            form.reset(userData.role === 'farmer' ? {
                name: userData.name,
                phoneNumber: userData.phoneNumber,
                address: userData.address,
                city: userData.city,
                state: userData.state,
                pincode: userData.pincode
            } : {
                companyName: userData.companyName,
                email: userData.email
            });
        }
    }

    useEffect(() => {
        loadUser();
    }, []);

    const handleUpdateProfile = (data: any) => {
        const storedUser = JSON.parse(localStorage.getItem('loggedInUser') || '{}');
        const updatedData = { ...storedUser, ...data };
        if (data.companyName) {
            updatedData.name = data.companyName;
        }

        localStorage.setItem('loggedInUser', JSON.stringify(updatedData));
        loadUser(); // Reload user data to update UI
        setIsDialogOpen(false);
        toast({
            title: 'Profile Updated',
            description: 'Your profile information has been successfully updated.',
        });
    }

    if (!user) {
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


  return (
    <div className="space-y-8">
      {/* Profile Header */}
      <div className="flex flex-col sm:flex-row items-center gap-6">
        <Avatar className="h-24 w-24">
          <AvatarImage src={user.avatar} alt={user.name} />
          <AvatarFallback>{user.name.charAt(0)}</AvatarFallback>
        </Avatar>
        <div className="text-center sm:text-left">
          <h1 className="text-3xl font-bold">{user.name}</h1>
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
                        {user.role === 'farmer' ? renderFarmerEditForm() : renderCompanyEditForm()}
                        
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
                        {user.role === 'farmer' ? 'Full Name' : 'Company Name'}
                    </Label>
                    <p>{user.name}</p>
                </div>
                {user.email && (
                     <div>
                        <Label className="text-xs text-muted-foreground">Email</Label>
                        <p>{user.email}</p>
                    </div>
                )}
                {user.address && user.city && (
                     <div>
                        <Label className="text-xs text-muted-foreground">Location</Label>
                        <p>{user.address}, {user.city}, {user.state}</p>
                    </div>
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
                <Label htmlFor="language-switch" className="flex items-center gap-3">
                  <Languages className="h-5 w-5 text-muted-foreground" />
                  <span>Language</span>
                </Label>
                 <div className='flex items-center gap-2'>
                    <span className="text-sm text-muted-foreground">EN</span>
                     <Switch
                        id="language-switch"
                        checked={language === 'kn'}
                        onCheckedChange={toggleLanguage}
                    />
                    <span className="text-sm text-muted-foreground">KN</span>
                </div>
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
               <Button variant="outline">
                    <Lock className="mr-2 h-4 w-4" />
                    Change Password
                </Button>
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

    