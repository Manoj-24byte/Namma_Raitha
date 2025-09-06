
'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

export default function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const router = useRouter();
  const [isClient, setIsClient] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  
  useEffect(() => {
    setIsClient(true);
    const storedAdminStatus = localStorage.getItem('adminLoggedIn');
    if (storedAdminStatus === 'true') {
        setIsLoggedIn(true);
    } else {
        router.replace('/admin/login');
    }
  }, [router]);
  
  if (!isClient || !isLoggedIn) {
    return (
        <div className="flex items-center justify-center min-h-[calc(100vh-56px)]">
            <p>Loading...</p>
        </div>
    );
  }

  return <>{children}</>;
}
