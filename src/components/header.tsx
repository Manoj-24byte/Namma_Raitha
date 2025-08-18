import { Leaf } from 'lucide-react';
import { SidebarTrigger } from './ui/sidebar';

export function Header() {
  return (
    <header className="py-4 px-4 md:px-8 border-b border-black/10 bg-background/80 backdrop-blur-sm sticky top-0 z-10">
      <div className="container mx-auto flex items-center gap-4">
        <div className="md:hidden">
          <SidebarTrigger />
        </div>
        <div className="flex items-center gap-2">
            <Leaf className="text-primary" size={28} />
            <h1 className="text-2xl font-bold font-headline text-primary tracking-tight">
            AgriAssist
            </h1>
        </div>
      </div>
    </header>
  );
}
