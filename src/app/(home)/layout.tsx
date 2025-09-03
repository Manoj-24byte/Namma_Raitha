
import { Sidebar, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { Header } from '@/components/header';
import { AIAssistant } from '@/components/ai-assistant';
import { CartSheet } from '@/components/cart-sheet';
import { Button } from '@/components/ui/button';
import { Bot } from 'lucide-react';
import { NavigationMenu } from '@/components/navigation-menu';
import { Dialog, DialogContent, DialogTrigger, DialogHeader, DialogTitle } from '@/components/ui/dialog';

export default function HomeLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
      <SidebarProvider>
        <Dialog>
            <DialogTrigger asChild>
                <div className="fixed bottom-4 right-4 z-50">
                    <Button size="icon" className="rounded-full shadow-lg w-16 h-16">
                        <Bot className="h-8 w-8" />
                    </Button>
                </div>
            </DialogTrigger>
            <DialogContent className="w-[90vw] max-w-[48rem] h-[80vh] p-0 flex flex-col">
                <DialogHeader className="sr-only">
                  <DialogTitle>AI Assistant</DialogTitle>
                </DialogHeader>
                <AIAssistant />
            </DialogContent>
        </Dialog>

        <Sidebar>
            <NavigationMenu />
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
