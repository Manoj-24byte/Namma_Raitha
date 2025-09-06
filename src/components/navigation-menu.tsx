
'use client';

import Link from 'next/link';
import {
  Home,
  MessageSquareText,
  FileText,
  Wheat,
  SprayCan,
  Wrench,
  BookOpen,
  LogOut,
  Store,
  Briefcase,
  Bot,
  User,
} from 'lucide-react';
import { useSidebar } from './ui/sidebar';
import { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { useRouter } from 'next/navigation';

type UserRole = 'farmer' | 'company';

const navItems: Record<UserRole, { href: string; label: string; icon: React.ReactNode }[]> = {
  farmer: [
    { href: '/home', label: 'Home', icon: <Home className="h-5 w-5" /> },
    { href: '/chats', label: 'AI Assistant', icon: <Bot className="h-5 w-5" /> },
    { href: '/marketplace', label: 'Marketplace', icon: <Store className="h-5 w-5" /> },
    { href: '/forum', label: 'Community Forum', icon: <MessageSquareText className="h-5 w-5" /> },
    { href: '/contracts', label: 'Contracts', icon: <FileText className="h-5 w-5" /> },
    { href: '/fertilizers', label: 'Fertilizers', icon: <Wheat className="h-5 w-5" /> },
    { href: '/pesticides', label: 'Pesticides', icon: <SprayCan className="h-5 w-5" /> },
    { href: '/tools', label: 'Farming Tools', icon: <Wrench className="h-5 w-5" /> },
    { href: '/guidelines', label: 'Usage Guidelines', icon: <BookOpen className="h-5 w-5" /> },
  ],
  company: [
    { href: '/home', label: 'Home', icon: <Home className="h-5 w-5" /> },
    { href: '/marketplace', label: 'Marketplace', icon: <Store className="h-5 w-5" /> },
    { href: '/contracts', label: 'Contracts', icon: <Briefcase className="h-5 w-5" /> },
    { href: '/guidelines', label: 'Usage Guidelines', icon: <BookOpen className="h-5 w-5" /> },
  ],
};


export function NavigationMenu() {
  const { setOpen } = useSidebar();
  const router = useRouter();
  const [userRole, setUserRole] = useState<UserRole | null>(null);
  const [isClient, setIsClient] = useState(false);
  
  useEffect(() => {
    // This effect ensures this code runs only on the client, avoiding hydration mismatch.
    setIsClient(true);
    const storedUser = localStorage.getItem('loggedInUser');
    if (storedUser) {
      const user = JSON.parse(storedUser);
      setUserRole(user.role || 'farmer');
    } else {
        // If no user, maybe redirect to login
        router.push('/');
    }
  }, [router]);

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    router.push(href);
    setOpen(false);
  };
  
  const handleLogout = () => {
    if (typeof window !== 'undefined') {
        localStorage.removeItem('loggedInUser');
    }
    router.push('/');
    setOpen(false);
  };

  if (!isClient || !userRole) {
    return null; // Render nothing on the server and on initial client load
  }

  const navigationItems = navItems[userRole] || [];

  return (
    <div className="flex flex-col h-full">
      <nav className="flex-1 space-y-1 p-2">
        {navigationItems.map(({ href, label, icon }) => (
          <Link
            key={label}
            href={href}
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
