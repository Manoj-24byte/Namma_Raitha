
'use client';

import { ContractDashboard } from '@/components/contract-dashboard';
import { useSearchParams } from 'next/navigation';

export default function ContractsPage() {
  const searchParams = useSearchParams();
  const userType = searchParams.get('userType') as 'farmer' | 'company' | null;

  // Default to 'farmer' if no userType is specified for direct navigation
  const currentUserType = userType || 'farmer';

  return (
    <div className="flex flex-col flex-1">
      <main className="flex-grow container mx-auto p-4 md:p-8">
        <ContractDashboard userType={currentUserType} />
      </main>
      <footer className="text-center p-4 text-sm text-muted-foreground">
        Namma Raitha | Contract Farming
      </footer>
    </div>
  );
}
