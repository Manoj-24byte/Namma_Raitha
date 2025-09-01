
import { Sidebar, SidebarProvider, SidebarContent, SidebarInset, SidebarTrigger } from '@/components/ui/sidebar';
import { Header } from '@/components/header';
import { AIAssistant } from '@/components/ai-assistant';
import { Button } from '@/components/ui/button';
import { MessageSquare } from 'lucide-react';
import { CartSheet } from '@/components/cart-sheet';

export default function HomeLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
      <SidebarProvider>
        <CartSheet>
          <div className="flex flex-col min-h-screen">
            <Header />
            <div className="flex flex-1">
              <SidebarInset>
                <main className="flex-1">
                  {children}
                </main>
              </SidebarInset>
              <Sidebar>
                <SidebarContent className="p-0">
                  <AIAssistant />
                </SidebarContent>
              </Sidebar>
            </div>
          </div>
          <div className="fixed bottom-6 right-6 z-50">
            <SidebarTrigger asChild>
              <Button variant="default" size="icon" className="rounded-full shadow-lg h-14 w-14">
                <MessageSquare className="h-6 w-6" />
              </Button>
            </SidebarTrigger>
          </div>
        </CartSheet>
      </SidebarProvider>
  );
}
