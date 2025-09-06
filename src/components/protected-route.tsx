
'use client';

import { useAuth } from '@/context/auth-context';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Loader2 } from 'lucide-react';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles: Array<'farmer' | 'company' | 'admin'>;
}

export function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) {
      return; // Wait for the auth state to be determined
    }

    if (!user) {
      // If not logged in, redirect to the appropriate login page
      router.replace(allowedRoles.includes('admin') ? '/admin/login' : '/');
    } else if (!allowedRoles.includes(user.role)) {
      // If logged in but with the wrong role, redirect to their default home
      router.replace(user.role === 'admin' ? '/admin' : '/home');
    }
  }, [user, loading, router, allowedRoles]);

  // While loading, or if the user is not yet available or not authorized, show a loader.
  // This prevents content from flashing before the redirect happens.
  if (loading || !user || !allowedRoles.includes(user.role)) {
    return (
      <div className="flex h-screen w-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  // If the user is authenticated and has the correct role, render the children.
  return <>{children}</>;
}
