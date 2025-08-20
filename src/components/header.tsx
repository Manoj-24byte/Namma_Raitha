
import { Leaf, BookOpen } from 'lucide-react';
import Link from 'next/link';
import { Button } from './ui/button';

export function Header() {
  return (
    <header className="py-4 px-4 md:px-8 border-b border-black/10 bg-background/80 backdrop-blur-sm sticky top-0 z-10">
      <div className="container mx-auto flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2">
            <Leaf className="text-primary" size={28} />
            <h1 className="text-2xl font-bold font-headline text-primary tracking-tight">
            AgriAssist
            </h1>
        </Link>

        <nav>
          <Link href="/guidelines" passHref>
            <Button variant="outline">
              <BookOpen className="mr-2 h-4 w-4" />
              Usage Guidelines
            </Button>
          </Link>
        </nav>
      </div>
    </header>
  );
}
