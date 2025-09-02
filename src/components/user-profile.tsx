
'use client';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Fingerprint, Languages, Lock, Moon, Palette, Pencil, Sun, User } from 'lucide-react';
import { Switch } from './ui/switch';
import { Label } from './ui/label';

// Mock user data - in a real app, this would come from an auth context
const user = {
  name: 'Raju Kumar',
  email: 'raju.k@example.com',
  role: 'Farmer',
  avatar: 'https://github.com/shadcn.png',
  location: 'Mysuru, Karnataka',
};

export function UserProfile() {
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
          <p className="text-muted-foreground">{user.role}</p>
        </div>
        <Button variant="outline" className="sm:ml-auto">
          <Pencil className="mr-2 h-4 w-4" />
          Edit Profile
        </Button>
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
                    <Label className="text-xs text-muted-foreground">Full Name</Label>
                    <p>{user.name}</p>
                </div>
                 <div>
                    <Label className="text-xs text-muted-foreground">Email</Label>
                    <p>{user.email}</p>
                </div>
                 <div>
                    <Label className="text-xs text-muted-foreground">Location</Label>
                    <p>{user.location}</p>
                </div>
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
                    <Switch id="theme-switch" />
                    <Moon className="h-5 w-5" />
                </div>
              </div>
              <div className="flex items-center justify-between">
                <Label htmlFor="language-switch" className="flex items-center gap-3">
                  <Languages className="h-5 w-5 text-muted-foreground" />
                  <span>Language</span>
                </Label>
                <p className="text-sm text-muted-foreground">English</p>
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
