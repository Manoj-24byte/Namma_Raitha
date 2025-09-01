
import { Sidebar, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { Header } from '@/components/header';
import { AIAssistant } from '@/components/ai-assistant';
import { CartSheet } from '@/components/cart-sheet';
import { Button } from '@/components/ui/button';
import { Menu } from 'lucide-react';

export default function HomeLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
      <SidebarProvider>
        <div className="fixed bottom-4 right-4 z-50">
            <SidebarTrigger asChild>
                <Button size="icon" className="rounded-full shadow-lg w-16 h-16">
                    <Menu className="h-8 w-8" />
                </Button>
            </SidebarTrigger>
        </div>
        <Sidebar>
            <AIAssistant />
        </Sidebar>
        <CartSheet>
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
