
'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Home, LogOut } from 'lucide-react';

export default function AdminLayout({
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

  const handleLogout = () => {
    localStorage.removeItem('adminLoggedIn');
    router.push('/admin/login');
  }

  const handleGoHome = () => {
    router.push('/');
  }
  
  if (!isClient || !isLoggedIn) {
    return (
        <div className="flex items-center justify-center min-h-screen">
            {/* You can add a loader here */}
            <p>Loading...</p>
        </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-muted/40">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-background px-4 sm:static sm:h-auto sm:border-0 sm:bg-transparent sm:px-6">
            <h1 className="text-xl font-bold">Admin Dashboard</h1>
            <div className="ml-auto flex items-center gap-2">
                 <Button variant="outline" size="sm" onClick={handleGoHome}>
                    <Home className="h-4 w-4 mr-2" />
                    Go to Main Site
                </Button>
                <Button variant="outline" size="sm" onClick={handleLogout}>
                    <LogOut className="h-4 w-4 mr-2" />
                    Logout
                </Button>
            </div>
        </header>
        <main className="flex-1 p-4 sm:px-6 sm:py-0">
            {children}
        </main>
    </div>
  );
}
