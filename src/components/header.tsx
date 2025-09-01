
'use client';

import { Leaf, BookOpen, ShoppingCart, Languages, Loader2, Store, FileText, MessageSquareText, LogOut, Menu } from 'lucide-react';
import Link from 'next/link';
import { Button } from './ui/button';
import { useCart } from './cart-sheet';
import { Badge } from './ui/badge';
import { useLanguage } from '@/context/language-context';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { useRouter } from 'next/navigation';
import { useSidebar, SidebarTrigger } from './ui/sidebar';

export function Header() {
  const { cart, setOpen } = useCart();
  const { toggleLanguage, isTranslating, getUiText } = useLanguage();
  const { isMobile, toggleSidebar } = useSidebar();
  const itemCount = cart.reduce((total, item) => total + item.quantity, 0);
  const router = useRouter();

  const currentUiText = getUiText();
  
  const handleLogout = () => {
    // In a real app, you'd clear session/token here
    router.push('/');
  };

  return (
    <header className="py-4 px-4 md:px-8 border-b border-black/10 bg-background/80 backdrop-blur-sm sticky top-0 z-40">
      <div className="container mx-auto flex items-center justify-between gap-4">
        <Link href="/home" className="flex items-center gap-2">
            <Leaf className="text-primary" size={28} />
            <h1 className="text-2xl font-bold font-headline text-primary tracking-tight">
            {currentUiText.appName}
            </h1>
        </Link>

        <nav className="flex items-center gap-2 flex-wrap">
          <Button variant="outline" size="icon" onClick={toggleLanguage} disabled={isTranslating} title={currentUiText.languageToggle}>
              {isTranslating ? <Loader2 className="animate-spin" /> : <Languages />}
          </Button>
          <Button variant="outline" size="icon" className="relative" onClick={() => setOpen(true)}>
            <ShoppingCart className="h-5 w-5" />
            {itemCount > 0 && (
              <Badge variant="destructive" className="absolute -top-2 -right-2 h-6 w-6 rounded-full flex items-center justify-center">
                {itemCount}
              </Badge>
            )}
            <span className="sr-only">{currentUiText.openCart}</span>
          </Button>
           <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="icon" className="rounded-full">
                <Avatar>
                  <AvatarImage src="https://github.com/shadcn.png" alt="User avatar" />
                  <AvatarFallback>U</AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>My Account</DropdownMenuLabel>
              <DropdownMenuSeparator />
               <DropdownMenuItem asChild>
                <Link href="/marketplace">
                  <Store className="mr-2 h-4 w-4" />
                  <span>Marketplace</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/forum">
                  <MessageSquareText className="mr-2 h-4 w-4" />
                  <span>Forum</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/contracts">
                  <FileText className="mr-2 h-4 w-4" />
                  <span>{currentUiText.contractsLink}</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/guidelines">
                  <BookOpen className="mr-2 h-4 w-4" />
                  <span>Usage Guidelines</span>
                </Link>
              </DropdownMenuItem>
               <DropdownMenuSeparator />
               <DropdownMenuItem onClick={handleLogout}>
                <LogOut className="mr-2 h-4 w-4" />
                <span>Log out</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <SidebarTrigger asChild>
             <Button variant="outline" size="icon">
                <Menu className="h-5 w-5"/>
                <span className="sr-only">Toggle AI Assistant</span>
              </Button>
          </SidebarTrigger>
        </nav>
      </div>
    </header>
  );
}
