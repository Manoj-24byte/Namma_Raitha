
import type {Metadata} from 'next';
import './globals.css';
import { Toaster } from "@/components/ui/toaster"
import { Sidebar, SidebarProvider, SidebarContent, SidebarInset, SidebarTrigger } from '@/components/ui/sidebar';
import { Header } from '@/components/header';
import { AIAssistant } from '@/components/ai-assistant';
import { Button } from '@/components/ui/button';
import { MessageSquare } from 'lucide-react';
import { CartSheet } from '@/components/cart-sheet';
import { LanguageProvider } from '@/context/language-context';

export const metadata: Metadata = {
  title: 'Namma Raitha',
  description: 'AI-powered crop disease detection and remedy recommendations.',
};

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
        <LanguageProvider>
          <SidebarProvider>
              <Sidebar>
                  <SidebarContent className="p-0">
                      <AIAssistant />
                  </SidebarContent>
              </Sidebar>
              <CartSheet>
                <SidebarInset>
                    <div className="flex flex-col min-h-screen">
                        <Header />
                        {children}
                    </div>
                </SidebarInset>
              </CartSheet>
              <div className="fixed bottom-6 right-6 z-50">
                  <SidebarTrigger asChild>
                      <Button variant="default" isIcon size="lg" className="rounded-full shadow-lg">
                          <MessageSquare />
                      </Button>
                  </SidebarTrigger>
              </div>
          </SidebarProvider>
        </LanguageProvider>
        <Toaster />
      </body>
    </html>
  );
}
