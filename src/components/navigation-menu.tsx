
'use client';

import Link from 'next/link';
import {
  BookOpen,
  FileText,
  MessageSquareText,
  Store,
  Wheat,
  SprayCan,
  Wrench,
  Home,
  Bot
} from 'lucide-react';
import { useSidebar } from './ui/sidebar';

const navigationItems = [
  { href: '/home', label: 'Home', icon: <Home /> },
  { href: '/marketplace', label: 'Marketplace', icon: <Store /> },
  { href: '/forum', label: 'Community Forum', icon: <MessageSquareText /> },
  { href: '/contracts', label: 'Contract Farming', icon: <FileText /> },
  { href: '/fertilizers', label: 'Fertilizers', icon: <Wheat /> },
  { href: '/pesticides', label: 'Pesticides', icon: <SprayCan /> },
  { href: '/tools', label: 'Farming Tools', icon: <Wrench /> },
  { href: '/guidelines', label: 'Usage Guidelines', icon: <BookOpen /> },
];

export function NavigationMenu() {
  const { setOpen } = useSidebar();

  const handleLinkClick = () => {
    setOpen(false);
  };

  return (
    <div className="flex flex-col h-full">
      <h2 className="p-4 text-lg font-semibold border-b">Menu</h2>
      <nav className="flex-1 space-y-2 p-4">
        {navigationItems.map(({ href, label, icon }) => (
          <Link
            key={label}
            href={href}
            onClick={handleLinkClick}
            className="flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary hover:bg-muted"
          >
            {icon}
            {label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
