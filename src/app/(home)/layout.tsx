
'use client';

import { Sidebar, SidebarProvider } from '@/components/ui/sidebar';
import { Header } from '@/components/header';
import { CartSheet } from '@/components/cart-sheet';
import { NavigationMenu } from '@/components/navigation-menu';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

// This component now acts as a guard.
// If a user is not logged in, they will be redirected to the login page.
export default function HomeLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const router = useRouter();
  const [isClient, setIsClient] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  
  useEffect(() => {
    setIsClient(true);
    const storedUser = localStorage.getItem('loggedInUser');
    if (storedUser) {
        setIsLoggedIn(true);
    } else {
        router.replace('/');
    }
  }, [router]);
  
  if (!isClient || !isLoggedIn) {
    // Render a loading state or null while checking auth
    return null;
  }

  return (
      <SidebarProvider>
        <CartSheet>
            <Sidebar>
                <NavigationMenu />
            </Sidebar>
            
            <div className="flex min-h-screen">
            <div className="flex flex-col flex-1">
                <Header />
                <main className="flex-1">
                {children}
                </main>
            </div>
            </div>
        </CartSheet>
      </SidebarProvider>
  );
}
