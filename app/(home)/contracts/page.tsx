
'use client';

import { ContractDashboard } from '@/components/contract-dashboard';
import { ProtectedRoute } from '@/components/protected-route';
import { useAuth } from '@/context/auth-context';
import { Loader2 } from 'lucide-react';

export default function ContractsPage() {
    const { user, loading } = useAuth();

    if (loading || !user) {
        return (
            <div className="flex h-full w-full items-center justify-center p-8">
                <Loader2 className="h-8 w-8 animate-spin" />
            </div>
        );
    }
    
  return (
    <ProtectedRoute allowedRoles={['farmer', 'company']} loginPath="/">
        <div className="flex flex-col flex-1">
        <main className="flex-grow container mx-auto p-4 md:p-8">
            <ContractDashboard userType={user.role as 'farmer' | 'company'} />
        </main>
        <footer className="text-center p-4 text-sm text-muted-foreground">
            Namma Raitha | Contract Farming
        </footer>
        </div>
    </ProtectedRoute>
  );
}
