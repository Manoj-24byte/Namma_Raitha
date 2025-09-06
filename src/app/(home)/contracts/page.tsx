
'use client';

import { ContractDashboard } from '@/components/contract-dashboard';
import { useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import { Skeleton } from '@/components/ui/skeleton';

export default function ContractsPage() {
    const router = useRouter();
    const [userType, setUserType] = useState<'farmer' | 'company'>('farmer'); // Default to farmer
    const [isVerified, setIsVerified] = useState(false);

    useEffect(() => {
        const storedUser = localStorage.getItem('loggedInUser');
        if (storedUser) {
            const user = JSON.parse(storedUser);
            setUserType(user.role || 'farmer');
            setIsVerified(true);
        } else {
            router.push('/');
        }
    }, [router]);

    if (!isVerified) {
        return (
            <div className="flex-grow container mx-auto p-4 md:p-8">
                <div className="space-y-4">
                    <Skeleton className="h-12 w-1/3" />
                    <Skeleton className="h-8 w-1/2" />
                </div>
                 <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                    <Skeleton className="h-64 w-full" />
                    <Skeleton className="h-64 w-full" />
                    <Skeleton className="h-64 w-full" />
                 </div>
            </div>
        ); 
    }

  return (
    <div className="flex flex-col flex-1">
      <main className="flex-grow container mx-auto p-4 md:p-8">
        <ContractDashboard userType={userType} />
      </main>
      <footer className="text-center p-4 text-sm text-muted-foreground">
        Namma Raitha | Contract Farming
      </footer>
    </div>
  );
}
