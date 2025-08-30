
'use client';

import { Leaf, BookOpen, ShoppingCart, Languages, Loader2, SprayCan, Wrench, FileText, Wheat } from 'lucide-react';
import Link from 'next/link';
import { Button } from './ui/button';
import { useCart } from './cart-sheet';
import { Badge } from './ui/badge';
import { useLanguage } from '@/context/language-context';

export function Header() {
  const { cart, setOpen } = useCart();
  const { language, toggleLanguage, isTranslating, getUiText } = useLanguage();
  const itemCount = cart.reduce((total, item) => total + item.quantity, 0);

  const currentUiText = getUiText();

  return (
    <header className="py-4 px-4 md:px-8 border-b border-black/10 bg-background/80 backdrop-blur-sm sticky top-0 z-10">
      <div className="container mx-auto flex items-center justify-between gap-4">
        <Link href="/market" className="flex items-center gap-2">
            <Leaf className="text-primary" size={28} />
            <h1 className="text-2xl font-bold font-headline text-primary tracking-tight">
            {currentUiText.appName}
            </h1>
        </Link>

        <nav className="flex items-center gap-2">
          <Link href="/market" passHref>
            <Button variant="outline">
              <Wheat className="mr-2 h-4 w-4" />
              {currentUiText.fertilizersLink}
            </Button>
          </Link>
           <Link href="/pesticides" passHref>
            <Button variant="outline">
              <SprayCan className="mr-2 h-4 w-4" />
              {currentUiText.pesticidesLink}
            </Button>
          </Link>
           <Link href="/tools" passHref>
            <Button variant="outline">
              <Wrench className="mr-2 h-4 w-4" />
              {currentUiText.toolsLink}
            </Button>
          </Link>
          <Link href="/contracts" passHref>
            <Button variant="outline">
              <FileText className="mr-2 h-4 w-4" />
              {currentUiText.contractsLink}
            </Button>
          </Link>
          <Link href="/guidelines" passHref>
            <Button variant="outline">
              <BookOpen className="mr-2 h-4 w-4" />
              {currentUiText.usageGuidelinesLink}
            </Button>
          </Link>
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
        </nav>
      </div>
    </header>
  );
}
