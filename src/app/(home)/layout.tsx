'use client';

import { Sidebar, SidebarProvider, SidebarInset } from '@/components/ui/sidebar';
import { Header } from '@/components/header';
import { CartSheet } from '@/components/cart-sheet';
import { NavigationMenu } from '@/components/navigation-menu';
import { AIAssistantProvider, useAIAssistant } from '@/context/ai-assistant-context';
import { Button } from '@/components/ui/button';
import { Bot } from 'lucide-react';
import dynamic from 'next/dynamic';

const AIAssistantWidget = dynamic(() =>
  import('@/components/ai-assistant-widget').then((mod) => mod.AIAssistantWidget)
);

function HomeLayoutContent({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
    const { isOpen, setOpen } = useAIAssistant();

    return (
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
                  <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-4">
                    {!isOpen && (
                         <Button
                            size="lg"
                            className="rounded-full h-16 w-16 shadow-lg"
                            onClick={() => setOpen(true)}
                        >
                            <Bot className="h-8 w-8" />
                            <span className="sr-only">AI Assistant</span>
                        </Button>
                    )}
                    {isOpen && <AIAssistantWidget />}
                  </div>
              </div>
          </CartSheet>
        </SidebarProvider>
    );
}


export default function HomeLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <AIAssistantProvider>
      <HomeLayoutContent>
        {children}
      </HomeLayoutContent>
    </AIAssistantProvider>
  );
}
