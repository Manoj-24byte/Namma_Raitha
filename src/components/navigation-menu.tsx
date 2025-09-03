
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
  Briefcase
} from 'lucide-react';
import { useSidebar } from './ui/sidebar';

const farmerNavItems = [
  { href: '/home', label: 'Home', icon: <Home /> },
  { href: '/marketplace', label: 'Marketplace', icon: <Store /> },
  { href: '/forum', label: 'Community Forum', icon: <MessageSquareText /> },
  { href: '/contracts', label: 'Contract Farming', icon: <FileText /> },
  { href: '/fertilizers', label: 'Fertilizers', icon: <Wheat /> },
  { href: '/pesticides', label: 'Pesticides', icon: <SprayCan /> },
  { href: '/tools', label: 'Farming Tools', icon: <Wrench /> },
  { href: '/guidelines', label: 'Usage Guidelines', icon: <BookOpen /> },
];

const companyNavItems = [
  { href: '/home', label: 'Home', icon: <Home /> },
  { href: '/marketplace', label: 'Marketplace', icon: <Store /> },
  { href: '/contracts', label: 'Contract Dashboard', icon: <Briefcase /> },
  { href: '/guidelines', label: 'Usage Guidelines', icon: <BookOpen /> },
];


export function NavigationMenu() {
  const { setOpen } = useSidebar();
  const searchParams = useSearchParams();
  const userType = searchParams.get('userType') || 'farmer';

  const navigationItems = userType === 'company' ? companyNavItems : farmerNavItems;

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    // Prevent default if it's the same page to avoid re-rendering
    if (window.location.pathname === href.split('?')[0]) {
        // But still want to close sidebar
    }
    const url = new URL(href, window.location.origin);
    if (!url.searchParams.has('userType')) {
      url.searchParams.set('userType', userType);
    }
    e.preventDefault();
    window.location.href = url.toString();
    setOpen(false);
  };

  return (
    <div className="flex flex-col h-full">
      <h2 className="p-4 text-lg font-semibold border-b">Menu</h2>
      <nav className="flex-1 space-y-2 p-4">
        {navigationItems.map(({ href, label, icon }) => (
          <Link
            key={label}
            href={`${href}${href.includes('?') ? '&' : '?'}userType=${userType}`}
            onClick={(e) => handleLinkClick(e, href)}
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
