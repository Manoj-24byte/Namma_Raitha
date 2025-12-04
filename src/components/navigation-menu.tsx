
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
  MessagesSquare,
  BarChart3,
  Share2,
  LayoutDashboard,
  Package,
} from 'lucide-react';
import { useSidebar } from './ui/sidebar';
import { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/auth-context';
import { useAIAssistant } from '@/context/ai-assistant-context';

type UserRole = 'farmer' | 'company' | 'admin' | 'seller';

const navItems: Record<UserRole, { href?: string; label: string; icon: React.ReactNode; action?: () => void; }[]> = {
  farmer: [
    { href: '/home', label: 'Home', icon: <Home className="h-5 w-5" /> },
    { label: 'AI Assistant', icon: <Bot className="h-5 w-5" />, action: 'toggleAIAssistant' },
    { href: '/order-history', label: 'Order History', icon: <Package className="h-5 w-5" /> },
    { href: '/chats', label: 'My Chats', icon: <MessagesSquare className="h-5 w-5" /> },
    { href: '/forum', label: 'Community Forum', icon: <MessageSquareText className="h-5 w-5" /> },
    { href: '/marketplace', label: 'Marketplace', icon: <Store className="h-5 w-5" /> },
    { href: '/contracts', label: 'Contracts', icon: <FileText className="h-5 w-5" /> },
    { href: '/fertilizers', label: 'Fertilizers', icon: <Wheat className="h-5 w-5" /> },
    { href: '/pesticides', label: 'Pesticides', icon: <SprayCan className="h-5 w-5" /> },
    { href: '/seeds', label: 'Seeds', icon: <Wheat className="h-5 w-5" /> },
    { href: '/tools', label: 'Farming Tools', icon: <Wrench className="h-5 w-5" /> },
    { href: '/guidelines', label: 'Usage Guidelines', icon: <BookOpen className="h-5 w-5" /> },
    { href: '/design', label: 'Design Diagram', icon: <Share2 className="h-5 w-5" /> },
  ],
  company: [
    { href: '/home', label: 'Home', icon: <Home className="h-5 w-5" /> },
    { href: '/order-history', label: 'Order History', icon: <Package className="h-5 w-5" /> },
    { href: '/chats', label: 'My Chats', icon: <MessagesSquare className="h-5 w-5" /> },
    { href: '/marketplace', label: 'Marketplace', icon: <Store className="h-5 w-5" /> },
    { href: '/contracts', label: 'Contracts', icon: <Briefcase className="h-5 w-5" /> },
    { href: '/guidelines', label: 'Usage Guidelines', icon: <BookOpen className="h-5 w-5" /> },
    { href: '/design', label: 'Design Diagram', icon: <Share2 className="h-5 w-5" /> },
  ],
  seller: [
      { href: '/seller-dashboard', label: 'Dashboard', icon: <LayoutDashboard className="h-5 w-5" /> },
      { href: '/order-history', label: 'Order History', icon: <Package className="h-5 w-5" /> },
      { href: '/marketplace', label: 'Marketplace', icon: <Store className="h-5 w-5" /> },
      { href: '/chats', label: 'My Chats', icon: <MessagesSquare className="h-5 w-5" /> },
  ],
  admin: [
      { href: '/admin/dashboard', label: 'Dashboard', icon: <LayoutDashboard className="h-5 w-5" /> },
      { href: '/design', label: 'Design Diagram', icon: <Share2 className="h-5 w-5" /> },
  ],
};


export function NavigationMenu() {
  const { setOpen: setSidebarOpen } = useSidebar();
  const { setOpen: setAIAssistantOpen } = useAIAssistant();
  const router = useRouter();
  const { user, logout, loading } = useAuth();
  
  const handleLinkClick = (e: React.MouseEvent, href: string) => {
    e.preventDefault();
    router.push(href);
    setSidebarOpen(false);
  };
  
  const handleLogout = () => {
    logout();
    router.push('/');
    setSidebarOpen(false);
  };
  
  const handleAction = (actionName: string) => {
    if (actionName === 'toggleAIAssistant') {
        setAIAssistantOpen(true);
    }
    setSidebarOpen(false);
  }

  if (loading || !user) {
    return null; // Render nothing while loading or if no user
  }

  const userRole = user.role as UserRole;
  const navigationItems = navItems[userRole] || [];

  return (
    <div className="flex flex-col h-full">
      <nav className="flex-1 space-y-1 p-2">
        {navigationItems.map(({ href, label, icon, action }) => (
          action ? (
             <Button
                key={label}
                variant="ghost"
                onClick={() => handleAction(action as string)}
                className="w-full justify-start flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary hover:bg-muted"
            >
              {icon}
              {label}
            </Button>
          ) : (
          <Link
            key={label}
            href={href!}
            onClick={(e) => handleLinkClick(e, href!)}
            className="flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary hover:bg-muted"
          >
            {icon}
            {label}
          </Link>
          )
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
