
'use client';

import { useAuth } from '@/context/auth-context';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Loader2 } from 'lucide-react';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles: Array<'farmer' | 'company' | 'admin' | 'seller'>;
  loginPath: string;
}

export function ProtectedRoute({ children, allowedRoles, loginPath }: ProtectedRouteProps) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) {
      return; // Wait for the auth state to be determined
    }

    if (!user) {
      // If not logged in, redirect to the appropriate login page for this section
      router.replace(loginPath);
    } else if (!allowedRoles.includes(user.role)) {
      // If logged in but with the wrong role, redirect to their default home
      if (user.role === 'admin') {
          router.replace('/admin/dashboard');
      } else if (user.role === 'seller') {
          router.replace(user.status === 'pending' || user.status === 'needs_correction' ? '/seller-verification' : '/seller-dashboard');
      } else {
          router.replace('/home');
      }
    } else if (user.role === 'seller' && user.status !== 'approved' && !window.location.pathname.includes('seller-verification')) {
        // If a seller is not approved and is trying to access a page other than verification, redirect them.
        router.replace('/seller-verification');
    }
  }, [user, loading, router, allowedRoles, loginPath]);

  // While loading, or if the user is not yet available or not authorized, show a loader.
  // This prevents content from flashing before the redirect happens.
  if (loading || !user || !allowedRoles.includes(user.role)) {
    return (
      <div className="flex h-screen w-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }
  
  if (user.role === 'seller' && user.status !== 'approved' && !window.location.pathname.includes('seller-verification')) {
     return (
      <div className="flex h-screen w-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  // If the user is authenticated and has the correct role, render the children.
  return <>{children}</>;
}
