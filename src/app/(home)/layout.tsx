
'use client';

import { Sidebar, SidebarProvider } from '@/components/ui/sidebar';
import { Header } from '@/components/header';
import { CartSheet } from '@/components/cart-sheet';
import { NavigationMenu } from '@/components/navigation-menu';
import { ProtectedRoute } from '@/components/protected-route';
import { AIAssistantWidget } from '@/components/ai-assistant-widget';
import { AIAssistantProvider } from '@/context/ai-assistant-context';

export default function HomeLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {

  return (
    <ProtectedRoute allowedRoles={['farmer', 'company']} loginPath="/">
      <AIAssistantProvider>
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
              <AIAssistantWidget />
          </CartSheet>
        </SidebarProvider>
      </AIAssistantProvider>
    </ProtectedRoute>
  );
}
