
'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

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
        router.replace('/admin/login');
    }
  }, [router]);
  
  // Render a loading state until verification is complete on the client.
  // This prevents the children from rendering on the server and causing a mismatch.
  if (!isVerified) {
    return (
        <div className="flex items-center justify-center min-h-screen">
            <p>Loading...</p>
        </div>
    );
  }

  // Once verified, render the actual content.
  return <>{children}</>;
}
