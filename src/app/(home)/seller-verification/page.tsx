
'use client';

import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { useAuth } from '@/context/auth-context';
import { Loader2, MailCheck } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function SellerVerificationPage() {
  const { user, loading, logout } = useAuth();
  const router = useRouter();

  useEffect(() => {
    // If the user is approved, redirect them to the dashboard.
    if (user?.status === 'approved') {
      router.replace('/seller-dashboard');
    }
    // If user is not a seller, or not pending, redirect home.
    if (user && (user.role !== 'seller' || user.status !== 'pending')) {
        router.replace('/home');
    }
  }, [user, router]);

  if (loading || !user || user.status !== 'pending') {
    return (
      <div className="flex h-screen w-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }
  
  return (
    <div className="flex items-center justify-center min-h-screen bg-muted/40 p-4">
        <Card className="max-w-md text-center">
            <CardHeader>
                <div className="mx-auto bg-primary text-primary-foreground p-3 rounded-full mb-4">
                    <MailCheck className="h-8 w-8" />
                </div>
                <CardTitle>Verification in Progress</CardTitle>
                <CardDescription>
                    Your account registration is complete and is now under review.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground">
                    We are currently verifying the business license and information you provided. You will receive an email notification once the review is complete. This process usually takes 1-2 business days.
                </p>
                <p className="text-sm text-muted-foreground">
                    You may close this window. You will be automatically redirected to your dashboard once your account is approved.
                </p>
                 <Button variant="outline" onClick={logout}>
                    Log Out
                </Button>
            </CardContent>
        </Card>
    </div>
  );
}
