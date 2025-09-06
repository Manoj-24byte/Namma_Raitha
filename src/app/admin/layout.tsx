
import { Sidebar, SidebarProvider } from '@/components/ui/sidebar';
import { Header } from '@/components/header';
import { NavigationMenu } from '@/components/navigation-menu';

export default function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
      <SidebarProvider>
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
      </SidebarProvider>
  );
}
