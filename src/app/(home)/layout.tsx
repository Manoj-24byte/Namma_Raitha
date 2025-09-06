
'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

// This component now acts as a guard.
// If a non-admin user lands here, they will be redirected to the login page.
export default function HomeLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const router = useRouter();

  useEffect(() => {
    const storedUser = localStorage.getItem('loggedInUser');
    if (storedUser) {
        const user = JSON.parse(storedUser);
        if (user.role === 'admin') {
            router.replace('/admin/dashboard');
        } else {
            // For now, we clear non-admin users and send them to login
             localStorage.removeItem('loggedInUser');
             router.replace('/');
        }
    } else {
        router.replace('/');
    }
  }, [router]);
  
  // Render a loading state or null while redirecting
  return null;
}
