
'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  BookOpen,
  FileText,
  MessageSquareText,
  Store,
  Wheat,
  SprayCan,
  Wrench,
  Home,
  Briefcase,
  User,
  LogOut,
} from 'lucide-react';
import { useSidebar } from './ui/sidebar';
import { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { useRouter } from 'next/navigation';

type UserRole = 'farmer' | 'company';

const navItems: Record<UserRole, { href: string; label: string; icon: React.ReactNode }[]> = {
  farmer: [
    { href: '/home', label: 'Home', icon: <Home className="h-5 w-5" /> },
    { href: '/marketplace', label: 'Marketplace', icon: <Store className="h-5 w-5" /> },
    { href: '/forum', label: 'Community Forum', icon: <MessageSquareText className="h-5 w-5" /> },
    { href: '/contracts', label: 'Contract Farming', icon: <FileText className="h-5 w-5" /> },
    { href: '/fertilizers', label: 'Fertilizers', icon: <Wheat className="h-5 w-5" /> },
    { href: '/pesticides', label: 'Pesticides', icon: <SprayCan className="h-5 w-5" /> },
    { href: '/tools', label: 'Farming Tools', icon: <Wrench className="h-5 w-5" /> },
    { href: '/guidelines', label: 'Usage Guidelines', icon: <BookOpen className="h-5 w-5" /> },
    { href: '/chats', label: 'Chats', icon: <MessageSquareText className="h-5 w-5" /> },
  ],
  company: [
    { href: '/home', label: 'Home', icon: <Home className="h-5 w-5" /> },
    { href: '/marketplace', label: 'Marketplace', icon: <Store className="h-5 w-5" /> },
    { href: '/contracts', label: 'Contract Dashboard', icon: <Briefcase className="h-5 w-5" /> },
    { href: '/guidelines', label: 'Usage Guidelines', icon: <BookOpen className="h-5 w-5" /> },
    { href: '/chats', label: 'Chats', icon: <MessageSquareText className="h-5 w-5" /> },
  ],
};


export function NavigationMenu() {
  const { setOpen } = useSidebar();
  const router = useRouter();
  const [userRole, setUserRole] = useState<UserRole>('farmer');
  
  useEffect(() => {
    // Safely access localStorage only on the client side
    const storedUser = localStorage.getItem('loggedInUser');
    if (storedUser) {
      const user = JSON.parse(storedUser);
      setUserRole(user.role || 'farmer');
    }
  }, []);

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    const url = new URL(href, window.location.origin);
    url.searchParams.set('userType', userRole);
    router.push(url.toString());
    setOpen(false);
  };
  
  const handleLogout = () => {
    if (typeof window !== 'undefined') {
        localStorage.removeItem('loggedInUser');
    }
    router.push('/');
    setOpen(false);
  };


  const navigationItems = navItems[userRole];

  return (
    <div className="flex flex-col h-full">
      <h2 className="p-4 text-lg font-semibold border-b">Menu</h2>
      <nav className="flex-1 space-y-1 p-2">
        {navigationItems.map(({ href, label, icon }) => (
          <Link
            key={label}
            href={`${href}?userType=${userRole}`}
            onClick={(e) => handleLinkClick(e, href)}
            className="flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary hover:bg-muted"
          >
            {icon}
            {label}
          </Link>
        ))}
      </nav>
      <div className="mt-auto p-2 border-t">
         <Link
            href="/profile"
            onClick={(e) => handleLinkClick(e, '/profile')}
            className="flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary hover:bg-muted"
          >
            <User className="h-5 w-5"/>
            My Profile
          </Link>
          <Button
            variant="ghost"
            onClick={handleLogout}
            className="w-full justify-start flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary hover:bg-muted"
          >
            <LogOut className="h-5 w-5"/>
            Log out
          </Button>
      </div>
    </div>
  );
}
