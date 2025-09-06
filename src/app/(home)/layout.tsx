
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
  const [isVerified, setIsVerified] = useState(false);
  
  useEffect(() => {
    // This effect runs only on the client-side
    const storedUser = localStorage.getItem('loggedInUser');
    if (storedUser) {
        setIsVerified(true);
    } else {
        router.replace('/');
    }
  }, [router]);
  
  // Render nothing until the client-side check is complete.
  // This prevents the children from rendering on the server and causing a mismatch.
  if (!isVerified) {
    return null;
  }

  // Once verified on the client, render the actual layout and children.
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
