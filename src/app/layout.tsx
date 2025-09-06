
'use client';

import './globals.css';
import { Toaster } from "@/components/ui/toaster"
import { LanguageProvider } from '@/context/language-context';
import { ThemeProvider } from '@/components/theme-provider';
import { AuthProvider } from '@/context/auth-context';
import { usePathname } from 'next/navigation';
import { Sidebar, SidebarProvider } from '@/components/ui/sidebar';
import { Header } from '@/components/header';
import { CartSheet } from '@/components/cart-sheet';
import { NavigationMenu } from '@/components/navigation-menu';
import { ProtectedRoute } from '@/components/protected-route';

function AppLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const pathname = usePathname();
  const isAuthPage = pathname === '/' || pathname === '/admin/login';
  const isAdminPage = pathname.startsWith('/admin');

  if (isAuthPage || (isAdminPage && pathname !== '/admin')) {
      return <>{children}</>;
  }

  if (isAdminPage) {
      return (
          <ProtectedRoute allowedRoles={['admin']}>
              {children}
          </ProtectedRoute>
      );
  }

  return (
    <ProtectedRoute allowedRoles={['farmer', 'company']}>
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
    </ProtectedRoute>
  );
}


export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=PT+Sans:ital,wght@0,400;0,700;1,400;1,700&display=swap" rel="stylesheet" />
      </head>
      <body className="font-body antialiased">
        <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
        >
          <AuthProvider>
            <LanguageProvider>
              <AppLayout>
                {children}
              </AppLayout>
            </LanguageProvider>
            <Toaster />
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
