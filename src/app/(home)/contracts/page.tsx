
'use client';

import { ContractDashboard } from '@/components/contract-dashboard';
import { useSearchParams } from 'next/navigation';
import { useState, useEffect } from 'react';

export default function ContractsPage() {
    const [userType, setUserType] = useState<'farmer' | 'company' | null>(null);

    useEffect(() => {
        const storedUser = localStorage.getItem('loggedInUser');
        if (storedUser) {
            const user = JSON.parse(storedUser);
            setUserType(user.role || 'farmer');
        } else {
            // Fallback for direct navigation if no user in local storage
            const searchParams = new URLSearchParams(window.location.search);
            const userTypeFromUrl = searchParams.get('userType') as 'farmer' | 'company' | null;
            setUserType(userTypeFromUrl || 'farmer');
        }
    }, []);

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
