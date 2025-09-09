
'use client';

import { Sidebar, SidebarProvider, SidebarInset } from '@/components/ui/sidebar';
import { Header } from '@/components/header';
import { CartSheet } from '@/components/cart-sheet';
import { NavigationMenu } from '@/components/navigation-menu';
import { AIAssistantWidget } from '@/components/ai-assistant-widget';
import { AIAssistantProvider } from '@/context/ai-assistant-context';

export default function HomeLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {

  return (
      <AIAssistantProvider>
        <SidebarProvider>
          <CartSheet>
              <div className="flex min-h-screen flex-col">
                  <Header />
                  <div className="flex flex-1">
                      <Sidebar>
                          <NavigationMenu />
                      </Sidebar>
                      <SidebarInset>
                           <main className="flex-1">
                              {children}
                          </main>
                      </SidebarInset>
                  </div>
                  <AIAssistantWidget />
              </div>
          </CartSheet>
        </SidebarProvider>
      </AIAssistantProvider>
  );
}
