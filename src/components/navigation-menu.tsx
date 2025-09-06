
'use client';

import Link from 'next/link';
import {
  Home,
  Users,
  LogOut,
  Briefcase,
  Settings,
} from 'lucide-react';
import { useSidebar } from './ui/sidebar';
import { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { useRouter } from 'next/navigation';

type UserRole = 'farmer' | 'company' | 'admin';

const navItems: Record<UserRole, { href: string; label: string; icon: React.ReactNode }[]> = {
  farmer: [], // No items for farmer view anymore
  company: [], // No items for company view anymore
  admin: [
    { href: '/admin/dashboard', label: 'Dashboard', icon: <Home className="h-5 w-5" /> },
    { href: '/admin/users', label: 'User Management', icon: <Users className="h-5 w-5" /> },
    { href: '/admin/contracts', label: 'All Contracts', icon: <Briefcase className="h-5 w-5" /> },
    { href: '/admin/settings', label: 'Settings', icon: <Settings className="h-5 w-5" /> },
  ],
};


export function NavigationMenu() {
  const { setOpen } = useSidebar();
  const router = useRouter();
  const [userRole, setUserRole] = useState<UserRole>('admin'); 
  
  useEffect(() => {
    // Safely access localStorage only on the client side
    const storedUser = localStorage.getItem('loggedInUser');
    if (storedUser) {
      const user = JSON.parse(storedUser);
      setUserRole(user.role || 'admin');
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


  const navigationItems = navItems[userRole] || [];

  return (
    <div className="flex flex-col h-full">
      <h2 className="p-4 text-lg font-semibold border-b">Admin Menu</h2>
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
