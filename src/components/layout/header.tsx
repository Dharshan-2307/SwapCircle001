'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Repeat } from 'lucide-react';
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Menu } from 'lucide-react';

const Logo = () => (
  <Link href="/" className="flex items-center gap-2 text-xl font-bold">
    <Repeat className="h-6 w-6 text-primary" />
    <span className="text-foreground">SwapCircle</span>
  </Link>
);


const Header = () => {
  const isLoggedIn = false; // Static for now, can be replaced with actual auth state

  const navLinks = [
    { href: '/items', label: 'Browse Items' },
  ];

  return (
    <header className="bg-card shadow-sm sticky top-0 z-50">
      <div className="container mx-auto flex h-16 items-center justify-between px-4 md:px-6">
        <div className="flex items-center gap-6">
          <Logo />
          <nav className="hidden md:flex items-center gap-4">
            {navLinks.map(link => (
              <Link key={link.href} href={link.href} className="text-sm font-medium text-muted-foreground hover:text-foreground">
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
        
        <div className="hidden md:flex items-center gap-2">
          {isLoggedIn ? (
            // This section can be built out with user dropdown, etc.
            <></>
          ) : (
            <>
              <Button variant="ghost" asChild>
                <Link href="/login">Log In</Link>
              </Button>
              <Button asChild>
                <Link href="/signup">Sign Up</Link>
              </Button>
            </>
          )}
        </div>

        <div className="md:hidden">
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon">
                <Menu className="h-6 w-6" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right">
              <div className="flex flex-col gap-6 p-6">
                <Logo />
                <nav className="flex flex-col gap-4">
                  {navLinks.map(link => (
                    <Link key={link.href} href={link.href} className="text-lg font-medium text-muted-foreground hover:text-foreground">
                      {link.label}
                    </Link>
                  ))}
                </nav>
                <div className="border-t pt-6 flex flex-col gap-2">
                   <Button className="w-full" variant="ghost" asChild>
                    <Link href="/login">Log In</Link>
                  </Button>
                  <Button className="w-full" asChild>
                    <Link href="/signup">Sign Up</Link>
                  </Button>
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
};

export default Header;
