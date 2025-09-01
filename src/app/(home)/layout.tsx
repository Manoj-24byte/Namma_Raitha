
import { Sidebar, SidebarProvider, SidebarContent, SidebarInset } from '@/components/ui/sidebar';
import { Header } from '@/components/header';
import { AIAssistant } from '@/components/ai-assistant';
import { CartSheet } from '@/components/cart-sheet';

export default function HomeLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
      <SidebarProvider>
        <CartSheet>
          <div className="flex min-h-screen">
            <div className="flex flex-col flex-1">
              <Header />
              <main className="flex-1">
                {children}
              </main>
            </div>
            <Sidebar>
              <AIAssistant />
            </Sidebar>
          </div>
        </CartSheet>
      </SidebarProvider>
  );
}
