

'use client';

import { Leaf, ShoppingCart, Languages, Menu, LogOut, User, Sun } from 'lucide-react';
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
import { SidebarTrigger } from './ui/sidebar';
import { useAuth } from '@/context/auth-context';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { WeatherWidget } from './weather-widget';
import { Notifications } from './notifications';
import { Skeleton } from './ui/skeleton';
import { useEffect, useState } from 'react';


export function Header() {
  const { cart, setOpen } = useCart();
  const { toggleLanguage, isTranslating, getUiText } = useLanguage();
  const { user, logout, loading } = useAuth();
  const itemCount = cart.reduce((total, item) => total + item.quantity, 0);
  const router = useRouter();
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const currentUiText = getUiText();
  
  const handleLogout = () => {
    logout();
    router.push('/');
  };

  return (
    <header className="py-4 px-4 md:px-8 border-b border-black/10 bg-background/80 backdrop-blur-sm sticky top-0 z-40">
      <div className="container mx-auto flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <SidebarTrigger asChild>
             <Button variant="outline" size="icon">
                <Menu className="h-5 w-5"/>
                <span className="sr-only">Toggle Sidebar</span>
              </Button>
          </SidebarTrigger>
          <Link href="/home" className="flex items-center gap-2">
              <Leaf className="text-primary" size={28} />
              <h1 className="text-2xl font-bold font-headline text-primary tracking-tight">
              {currentUiText.appName}
              </h1>
          </Link>
        </div>


        <nav className="flex items-center gap-2 flex-wrap">
          {user?.role === 'farmer' && (
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" size="icon" title="View Weather">
                  <Sun />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-80" align="end">
                <WeatherWidget />
              </PopoverContent>
            </Popover>
          )}

          <Notifications />

          <Button variant="outline" size="icon" onClick={toggleLanguage} disabled={isTranslating} title={currentUiText.languageToggle}>
              {isTranslating ? <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div> : <Languages />}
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
          
          {!isMounted ? (
            <Skeleton className="h-10 w-10 rounded-full" />
          ) : user ? (
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                <Button variant="outline" size="icon" className="rounded-full">
                    <Avatar>
                    <AvatarImage src={user?.avatarUrl} alt="User avatar" />
                    <AvatarFallback>{(user.name || user.companyName)?.charAt(0)}</AvatarFallback>
                    </Avatar>
                </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                <DropdownMenuLabel>My Account</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => router.push(`/profile`)}>
                    <User className="mr-2 h-4 w-4" />
                    <span>My Profile</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleLogout}>
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>Log out</span>
                </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
          ) : null}
        </nav>
      </div>
    </header>
  );
}
