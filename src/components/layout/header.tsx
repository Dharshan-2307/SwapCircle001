'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Repeat, Menu, LogOut, User as UserIcon, Inbox, PlusCircle, Package, Search, HelpCircle, Home } from 'lucide-react';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetClose
} from "@/components/ui/sheet";
import { useUser, useAuth, useFirestore, useCollection } from '@/firebase';
import { signOut } from 'firebase/auth';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useRef, useMemo } from 'react';
import { collection, query, where, or } from 'firebase/firestore';
import { useMemoFirebase } from '@/firebase/provider';
import { Trade } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { useIsMobile } from '@/hooks/use-mobile';


const Logo = () => (
  <Link href="/" className="flex items-center gap-2 text-xl font-bold">
    <Repeat className="h-6 w-6 text-primary" />
    <span className="text-foreground">SwapCircle</span>
  </Link>
);


const Header = () => {
  const { user, isUserLoading } = useUser();
  const auth = useAuth();
  const firestore = useFirestore();
  const router = useRouter();
  const { toast } = useToast();
  const [hasMounted, setHasMounted] = useState(false);
  const isMobile = useIsMobile();

  // Refs to store previous state to detect NEW events
  const previousTradesRef = useRef<Trade[]>([]);
  const previousAcceptedTradesRef = useRef<Trade[]>([]);

  useEffect(() => {
    setHasMounted(true);
  }, []);

  // --- QUERIES for NOTIFICATIONS ---

  // 1. New incoming trade requests for the current user
  const pendingTradesQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(
      collection(firestore, 'trades'),
      where('receiverId', '==', user.uid),
      where('status', '==', 'pending')
    );
  }, [firestore, user]);
  
  // 2. Trades proposed by the user that just got accepted
  const acceptedTradesQuery = useMemoFirebase(() => {
    if(!user) return null;
    return query(
        collection(firestore, 'trades'),
        where('proposerId', '==', user.uid),
        where('status', '==', 'accepted')
    );
  }, [firestore, user]);


  const { data: pendingTrades } = useCollection<Trade>(pendingTradesQuery);
  const { data: acceptedTrades } = useCollection<Trade>(acceptedTradesQuery);

  // --- NOTIFICATION LOGIC ---

  // Effect for new trade requests
  useEffect(() => {
    if (hasMounted && pendingTrades) {
      if (pendingTrades.length > (previousTradesRef.current?.length ?? 0)) {
        const newTrade = pendingTrades.find(p => !previousTradesRef.current.some(pt => pt.id === p.id));
        if (newTrade) {
          toast({
            title: "New Trade Request!",
            description: `${newTrade.proposerUsername} wants to trade for your ${newTrade.receiverItem.name}.`,
            action: (
              <Button asChild variant="secondary" size="sm">
                <Link href="/inbox">View</Link>
              </Button>
            ),
          });
        }
      }
      previousTradesRef.current = pendingTrades;
    } else if (pendingTrades) {
      previousTradesRef.current = pendingTrades;
    }
  }, [pendingTrades, hasMounted, toast]);
  
  // Effect for newly accepted trades
  useEffect(() => {
    if (hasMounted && acceptedTrades) {
        // Find trades that are now 'accepted' but were 'pending' previously
        const newlyAccepted = acceptedTrades.filter(at => 
            previousAcceptedTradesRef.current.some(pat => pat.id === at.id && pat.status === 'pending')
        );

        newlyAccepted.forEach(trade => {
            toast({
                title: "Trade Accepted! 🎉",
                description: `${trade.receiverUsername} accepted your trade for ${trade.receiverItem.name}.`,
                 action: (
                  <Button asChild variant="secondary" size="sm">
                    <Link href="/inbox">Chat Now</Link>
                  </Button>
                ),
            });
        });
    }

    // We update the ref with all trades the user proposed, so we can track status changes
    // This query is not ideal as it grows, a better system would use a dedicated notifications collection.
    // For now, we snapshot the status of accepted trades to detect the change from pending.
    if(acceptedTrades) {
        const previouslyPending = previousTradesRef.current.filter(t => t.status === 'pending');
        previousAcceptedTradesRef.current = [...acceptedTrades, ...previouslyPending];
    }
  }, [acceptedTrades, hasMounted, toast]);


  // Unread notification count is just the number of pending trade requests
  const notificationCount = pendingTrades?.length ?? 0;
  const hasNotifications = notificationCount > 0;


  const handleLogout = async () => {
    await signOut(auth);
    router.push('/');
  };

  const navLinks = [
    { href: '/', label: 'Home', icon: Home },
    { href: '/items', label: 'Browse', icon: Search },
    { href: '/items/new', label: 'List Item', icon: PlusCircle },
    { href: '/#faq', label: 'FAQ', icon: HelpCircle },
  ];

  const getAvatarFallback = (name?: string | null) => {
    if (!name) return 'U';
    const initials = name.split(' ').map(n => n[0]).join('');
    return initials.slice(0, 2).toUpperCase();
  }

  const renderDesktopNav = () => (
    <div className="hidden md:flex items-center gap-8">
        <Logo />
        <nav className="hidden md:flex items-center gap-6">
        {navLinks.map(link => (
            <Link key={`${link.href}-${link.label}`} href={link.href} className="flex items-center gap-2 text-base font-medium text-muted-foreground hover:text-foreground">
            <link.icon className="h-4 w-4" />
            {link.label}
            </Link>
        ))}
        </nav>
    </div>
  );

  const renderMobileNav = () => (
     <div className="md:hidden">
        <Sheet>
        <SheetTrigger asChild>
            <Button variant="outline" size="icon">
            <Menu className="h-6 w-6" />
            </Button>
        </SheetTrigger>
        <SheetContent side="right">
            <SheetHeader className="sr-only">
            <SheetTitle>Navigation Menu</SheetTitle>
            </SheetHeader>
            <div className="flex flex-col gap-6 p-6">
            <Logo />
            <nav className="flex flex-col gap-4">
                {navLinks.map(link => (
                <SheetClose asChild key={`mobile-${link.href}-${link.label}`}>
                    <Link href={link.href} className="flex items-center gap-3 text-lg font-medium text-muted-foreground hover:text-foreground">
                    <link.icon className="h-5 w-5" />
                    {link.label}
                    </Link>
                </SheetClose>
                ))}
                {user && (
                    <>
                    <SheetClose asChild>
                        <Link href={`/profile/${user.uid}`} className="flex items-center gap-3 text-lg font-medium text-muted-foreground hover:text-foreground">
                            <UserIcon className="h-5 w-5" />
                            Profile
                        </Link>
                    </SheetClose>
                    <SheetClose asChild>
                        <Link href="/my-items" className="flex items-center gap-3 text-lg font-medium text-muted-foreground hover:text-foreground">
                            <Package className="h-5 w-5" />
                            My Items
                        </Link>
                    </SheetClose>
                    <SheetClose asChild>
                        <Link href="/inbox" className="relative flex items-center gap-3 text-lg font-medium text-muted-foreground hover:text-foreground">
                           {hasNotifications && (
                                <div className="absolute -left-1 top-1/2 -translate-y-1/2 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-xs text-white">
                                    {notificationCount}
                                </div>
                            )}
                            <Inbox className="h-5 w-5" />
                            Inbox
                        </Link>
                    </SheetClose>
                </>
                )}
            </nav>
            <div className="border-t pt-6 flex flex-col gap-2">
                {user ? (
                    <Button className="w-full" onClick={handleLogout}>Log Out</Button>
                ) : (
                <>
                    <SheetClose asChild>
                    <Button className="w-full" variant="ghost" asChild>
                        <Link href="/login">Log In</Link>
                    </Button>
                    </SheetClose>
                    <SheetClose asChild>
                    <Button className="w-full" asChild>
                        <Link href="/signup">Sign Up</Link>
                    </Button>
                    </SheetClose>
                </>
                )}
            </div>
            </div>
        </SheetContent>
        </Sheet>
    </div>
  );


  return (
    <header className="bg-card shadow-sm sticky top-0 z-50">
      <div className="container mx-auto flex h-16 items-center justify-between px-4 md:px-6">
        {hasMounted && isMobile ? <Logo /> : renderDesktopNav()}
        
        <div className="flex items-center gap-4">
          {!hasMounted || isUserLoading ? (
            <div className="flex items-center gap-4">
              <div className="h-8 w-20 animate-pulse rounded-md bg-muted" />
              <div className="h-8 w-8 animate-pulse rounded-full bg-muted" />
            </div>
          ) : user ? (
            <div className="flex items-center gap-2">
              <Button variant="ghost" asChild className="h-auto px-2 py-1 hidden md:flex flex-col items-center gap-0.5">
                <Link href="/my-items" title="My Items">
                  <Package className="h-5 w-5" />
                  <span className="text-xs font-medium">My Items</span>
                </Link>
              </Button>
              <Button variant="ghost" asChild className="h-auto px-2 py-1 relative mr-2 hidden md:flex flex-col items-center gap-0.5">
                <Link href="/inbox" title="Inbox">
                  {hasNotifications && (
                    <div className="absolute top-0 right-0 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-xs text-white">
                        {notificationCount}
                    </div>
                  )}
                  <Inbox className="h-5 w-5" />
                  <span className="text-xs font-medium">Inbox</span>
                </Link>
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="relative h-8 w-8 rounded-full">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={user.photoURL || undefined} alt={user.displayName || 'User'} />
                      <AvatarFallback>{getAvatarFallback(user.displayName)}</AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56" align="end" forceMount>
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-medium leading-none">{user.displayName}</p>
                      <p className="text-xs leading-none text-muted-foreground">{user.email}</p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href={`/profile/${user.uid}`}><UserIcon className="mr-2" /> Profile</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                      <Link href="/inbox" className="relative">
                        {hasNotifications && (
                           <div className="absolute left-1.5 top-1/2 -translate-y-1/2 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-xs text-white">
                                {notificationCount}
                           </div>
                        )}
                        <Inbox className="mr-2" /> Inbox
                      </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                      <Link href="/my-items"><Package className="mr-2" /> My Items</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/items/new"><PlusCircle className="mr-2" /> List New Item</Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout}>
                    <LogOut className="mr-2" />
                    Log out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          ) : (
            <div className="hidden md:flex items-center gap-2">
              <Button variant="ghost" asChild>
                <Link href="/login">Log In</Link>
              </Button>
              <Button asChild>
                <Link href="/signup">Sign Up</Link>
              </Button>
            </div>
          )}
           {hasMounted && isMobile && renderMobileNav()}
        </div>

      </div>
    </header>
  );
};

export default Header;
