

'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { AdminAreaLayout } from '@/components/admin-area-layout';

export default function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const router = useRouter();
  const [isVerified, setIsVerified] = useState(false);
  
  useEffect(() => {
    const storedAdminStatus = localStorage.getItem('adminLoggedIn');
    if (storedAdminStatus === 'true') {
        setIsVerified(true);
    } else {
        router.replace('/admin');
    }
  }, [router]);
  
  if (!isVerified) {
    return (
        <div className="flex items-center justify-center min-h-screen">
            <p>Loading...</p>
        </div>
    );
  }

  return <AdminAreaLayout>{children}</AdminAreaLayout>;
}
