
'use client';

import { ContractDashboard } from '@/components/contract-dashboard';
import { useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';

export default function ContractsPage() {
    const router = useRouter();
    const [userType, setUserType] = useState<'farmer' | 'company' | null>(null);

    useEffect(() => {
        const storedUser = localStorage.getItem('loggedInUser');
        if (storedUser) {
            const user = JSON.parse(storedUser);
            setUserType(user.role || 'farmer');
        } else {
            router.push('/');
        }
    }, [router]);

    if (!userType) {
        return <div>Loading...</div>; // Or a skeleton loader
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

