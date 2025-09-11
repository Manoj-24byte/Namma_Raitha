
'use client';

import { Sidebar, SidebarProvider, SidebarInset } from '@/components/ui/sidebar';
import { Header } from '@/components/header';
import { CartSheet } from '@/components/cart-sheet';
import { NavigationMenu } from '@/components/navigation-menu';
import { AIAssistantWidget } from '@/components/ai-assistant-widget';
import { AIAssistantProvider, useAIAssistant } from '@/context/ai-assistant-context';
import { ForumProvider, useForum } from '@/context/forum-context';
import { ForumWidget } from '@/components/forum-widget';

function WidgetContainer() {
  const { isOpen: isAIAssistantOpen } = useAIAssistant();
  const { isOpen: isForumOpen } = useForum();

  return (
      <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-4">
        {!isAIAssistantOpen && <ForumWidget />}
        {!isForumOpen && <AIAssistantWidget />}
      </div>
  )
}


export default function HomeLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {

  return (
    <AIAssistantProvider>
      <ForumProvider>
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
                  <WidgetContainer />
              </div>
          </CartSheet>
        </SidebarProvider>
      </ForumProvider>
    </AIAssistantProvider>
  );
}
