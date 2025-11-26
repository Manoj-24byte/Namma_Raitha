
'use client';

import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { useAuth } from '@/context/auth-context';
import { Loader2, MailCheck, AlertTriangle } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Button } from '@/components/ui/button';

export default function SellerVerificationPage() {
  const { user, loading, logout } = useAuth();
  const router = useRouter();

  useEffect(() => {
    // If the user is approved, redirect them to the dashboard.
    if (user?.status === 'approved') {
      router.replace('/seller-dashboard');
    }
    // If user is not a seller, or not in a pending/correction state, redirect home.
    if (user && (user.role !== 'seller' || !['pending', 'needs_correction'].includes(user.status))) {
        router.replace('/home');
    }
  }, [user, router]);

  if (loading || !user || !user.status || !['pending', 'needs_correction'].includes(user.status)) {
    return (
      <div className="flex h-screen w-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }
  
  const isPending = user.status === 'pending';

  return (
    <div className="flex items-center justify-center min-h-screen bg-muted/40 p-4">
        <Card className="max-w-md text-center">
            <CardHeader>
                <div className={`mx-auto p-3 rounded-full mb-4 ${isPending ? 'bg-primary text-primary-foreground' : 'bg-amber-500 text-white'}`}>
                   {isPending ? <MailCheck className="h-8 w-8" /> : <AlertTriangle className="h-8 w-8" />}
                </div>
                <CardTitle>{isPending ? 'Verification in Progress' : 'Action Required'}</CardTitle>
                <CardDescription>
                    {isPending ? 'Your account registration is under review.' : 'Your submission needs correction.'}
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                {isPending ? (
                    <p className="text-sm text-muted-foreground">
                        We are currently verifying the information you provided. You will receive an email notification once the review is complete. This process usually takes 1-2 business days.
                    </p>
                ) : (
                    <>
                        <p className="text-sm text-left text-destructive-foreground bg-destructive/80 p-3 rounded-md">
                            <span className="font-bold">Rejection Reason:</span> {user.rejectionReason || 'No reason provided.'}
                        </p>
                         <p className="text-sm text-muted-foreground">
                            Please review the feedback, make the necessary corrections, and re-submit your information through your profile.
                        </p>
                    </>
                )}
                
                <p className="text-sm text-muted-foreground pt-4">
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
