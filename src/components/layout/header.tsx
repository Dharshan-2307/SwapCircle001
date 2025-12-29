
'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Repeat, Menu, LogOut, User as UserIcon, PlusCircle, Package, Search, HelpCircle, Home, Inbox } from 'lucide-react';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetClose
} from "@/components/ui/sheet";
import { useUser, useAuth, useFirestore, useCollection, useDoc, addDocumentNonBlocking } from '@/firebase';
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
import { collection, query, where, or, orderBy, onSnapshot, Unsubscribe, doc } from 'firebase/firestore';
import { useMemoFirebase } from '@/firebase/provider';
import { Trade, Message, UserProfile } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { useIsMobile } from '@/hooks/use-mobile';
import { Notifications } from './notifications';
import BackButton from './back-button';


const Logo = () => (
  <Link href="/" className="flex items-center gap-2 text-xl font-bold text-foreground">
    <Repeat className="h-6 w-6 text-primary" />
    <span>SwapCircle</span>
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

  const previousTradesRef = useRef<Trade[]>([]);
  const previousAcceptedTradesRef = useRef<Trade[]>([]);
  const messageUnsubscribesRef = useRef<Record<string, Unsubscribe>>({});
  const knownMessagesRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    setHasMounted(true);
    // Cleanup all listeners on unmount
    return () => {
        Object.values(messageUnsubscribesRef.current).forEach(unsub => unsub());
    };
  }, []);

  // Fetch user profile from Firestore
  const userProfileRef = useMemoFirebase(() => {
    if (!user) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user]);

  const { data: userProfile } = useDoc<UserProfile>(userProfileRef);

  // --- QUERIES for NOTIFICATIONS ---

  const pendingTradesQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(
      collection(firestore, 'trades'),
      where('receiverId', '==', user.uid),
      where('status', '==', 'pending')
    );
  }, [firestore, user]);
  
  const acceptedTradesQuery = useMemoFirebase(() => {
    if(!user) return null;
    return query(
        collection(firestore, 'trades'),
        where('proposerId', '==', user.uid),
        where('status', '==', 'accepted')
    );
  }, [firestore, user]);

  const allUserTradesQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(
        collection(firestore, 'trades'),
        or(
            where('proposerId', '==', user.uid),
            where('receiverId', '==', user.uid)
        )
    );
  }, [firestore, user]);


  const { data: pendingTrades } = useCollection<Trade>(pendingTradesQuery);
  const { data: acceptedTrades } = useCollection<Trade>(acceptedTradesQuery);
  const { data: allUserTrades } = useCollection<Trade>(allUserTradesQuery);

  // --- NOTIFICATION LOGIC ---
  const createNotification = (userId: string, title: string, description: string, link: string) => {
    if (!firestore) return;
    const notificationsCollection = collection(firestore, 'users', userId, 'notifications');
    addDocumentNonBlocking(notificationsCollection, {
        userId,
        title,
        description,
        link,
        read: false,
        createdAt: new Date(),
    });
  };

  useEffect(() => {
    if (hasMounted && pendingTrades && user) {
      if (pendingTrades.length > (previousTradesRef.current?.length ?? 0)) {
        const newTrade = pendingTrades.find(p => !previousTradesRef.current.some(pt => pt.id === p.id));
        if (newTrade) {
            createNotification(
                user.uid,
                "New Trade Request!",
                `${newTrade.proposerUsername} wants to trade for your ${newTrade.receiverItem.name}.`,
                `/inbox`
            );
        }
      }
      previousTradesRef.current = pendingTrades;
    } else if (pendingTrades) {
      previousTradesRef.current = pendingTrades;
    }
  }, [pendingTrades, hasMounted, user, firestore]);
  
  useEffect(() => {
    if (hasMounted && acceptedTrades) {
        const newlyAccepted = acceptedTrades.filter(at => 
            previousAcceptedTradesRef.current.some(pat => pat.id === at.id && pat.status === 'pending')
        );

        newlyAccepted.forEach(trade => {
            createNotification(
                trade.proposerId,
                "Trade Accepted! 🎉",
                `${trade.receiverUsername} accepted your trade for ${trade.receiverItem.name}.`,
                `/inbox`
            );
        });
    }
    if(acceptedTrades) {
        const previouslyPending = previousTradesRef.current.filter(t => t.status === 'pending');
        previousAcceptedTradesRef.current = [...acceptedTrades, ...previouslyPending];
    }
  }, [acceptedTrades, hasMounted, firestore]);


  // Effect for new messages in any of the user's trades
  useEffect(() => {
    if (!firestore || !user || !allUserTrades || !hasMounted) {
        return;
    }

    const currentListeners = messageUnsubscribesRef.current;
    
    // Subscribe to new trades
    allUserTrades.forEach(trade => {
        // Only listen on active trades and if not already listening
        if ((trade.status === 'accepted' || trade.status === 'on-loan' || trade.status === 'return-pending') && !currentListeners[trade.id]) {
             const messagesQuery = query(
                collection(firestore, 'trades', trade.id, 'messages'),
                orderBy('createdAt', 'asc'), // Listen in ascending order
                where('createdAt', '!=', null)
            );
            
            let initialLoad = true;

            const unsubscribe = onSnapshot(messagesQuery, (snapshot) => {
                // On initial load, just populate known messages without showing toasts
                if (initialLoad) {
                    snapshot.docs.forEach(doc => {
                      if (!knownMessagesRef.current.has(doc.id)) {
                        knownMessagesRef.current.add(doc.id);
                      }
                    });
                    initialLoad = false;
                    return; 
                }

                // For subsequent changes, check for added documents
                snapshot.docChanges().forEach((change) => {
                    if (change.type === 'added') {
                        const message = { id: change.doc.id, ...change.doc.data() } as Message;
                        if (message.senderId !== user.uid && !knownMessagesRef.current.has(message.id!)) {
                            createNotification(
                                user.uid,
                                `New Message from ${message.senderId === trade.proposerId ? trade.proposerUsername : trade.receiverUsername}`,
                                `Regarding your trade for "${message.senderId === trade.proposerId ? trade.receiverItemName : trade.proposerItemName}"`,
                                `/inbox`
                            );
                           knownMessagesRef.current.add(message.id!);
                        }
                    }
                });
            });

            currentListeners[trade.id] = unsubscribe;
        }
    });

    // Unsubscribe from trades that are no longer active or have been removed
    Object.keys(currentListeners).forEach(tradeId => {
        const tradeExists = allUserTrades.some(t => t.id === tradeId && (t.status === 'accepted' || t.status === 'on-loan' || t.status === 'return-pending'));
        if (!tradeExists) {
            currentListeners[tradeId]();
            delete currentListeners[tradeId];
        }
    });

  }, [allUserTrades, firestore, user, hasMounted, toast]);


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
        <nav className="hidden md:flex items-center gap-2">
        {navLinks.map(link => (
            <Link
              key={`${link.href}-${link.label}`}
              href={link.href}
              className="flex items-center gap-2 text-base font-medium text-foreground p-2 rounded-md transition-colors hover:bg-accent/10 hover:text-accent-foreground whitespace-nowrap"
            >
              <link.icon className="h-4 w-4 text-muted-foreground" />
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
            <Button variant="ghost" size="icon" className="text-foreground hover:bg-accent/10">
              <Menu className="h-6 w-6" />
            </Button>
        </SheetTrigger>
        <SheetContent side="right" className="bg-popover text-popover-foreground border-l-border backdrop-blur-md">
            <SheetHeader className="sr-only">
            <SheetTitle>Navigation Menu</SheetTitle>
            </SheetHeader>
            <div className="flex flex-col gap-6 p-6">
            <Logo />
            <nav className="flex flex-col gap-4">
                {navLinks.map(link => (
                <SheetClose asChild key={`mobile-${link.href}-${link.label}`}>
                    <Link href={link.href} className="flex items-center gap-3 text-lg font-medium text-foreground hover:text-accent-foreground">
                    <link.icon className="h-5 w-5" />
                    {link.label}
                    </Link>
                </SheetClose>
                ))}
                {user && (
                    <>
                    <SheetClose asChild>
                        <Link href={`/profile/${user.uid}`} className="flex items-center gap-3 text-lg font-medium text-foreground hover:text-accent-foreground">
                            <UserIcon className="h-5 w-5" />
                            Profile
                        </Link>
                    </SheetClose>
                    <SheetClose asChild>
                        <Link href="/my-items" className="flex items-center gap-3 text-lg font-medium text-foreground hover:text-accent-foreground">
                            <Package className="h-5 w-5" />
                            My Items
                        </Link>
                    </SheetClose>
                    <SheetClose asChild>
                        <Link href="/inbox" className="relative flex items-center gap-3 text-lg font-medium text-foreground hover:text-accent-foreground">
                           {hasNotifications && (
                                <div className="absolute -left-1 top-1/2 -translate-y-1/2 flex h-5 w-5 items-center justify-center rounded-full bg-destructive text-xs text-destructive-foreground">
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
            <div className="border-t border-border pt-6 flex flex-col gap-2">
                {user ? (
                    <Button className="w-full bg-accent text-accent-foreground hover:bg-accent/90" onClick={handleLogout}>Log Out</Button>
                ) : (
                <>
                    <SheetClose asChild>
                    <Button className="w-full text-foreground" variant="ghost" asChild>
                        <Link href="/login">Log In</Link>
                    </Button>
                    </SheetClose>
                    <SheetClose asChild>
                    <Button className="w-full bg-primary text-primary-foreground hover:bg-primary/90" asChild>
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
    <header className="bg-card/80 border-b border-border sticky top-0 z-50 backdrop-blur-sm">
      <div className="container mx-auto flex h-16 items-center justify-between px-4 md:px-6">
        <BackButton />
        {hasMounted && isMobile ? <Logo /> : renderDesktopNav()}
        
        <div className="flex items-center gap-4">
          {!hasMounted || isUserLoading ? (
            <div className="flex items-center gap-4">
              <div className="h-8 w-20 animate-pulse rounded-md bg-muted" />
              <div className="h-8 w-8 animate-pulse rounded-full bg-muted" />
            </div>
          ) : user ? (
            <div className="flex items-center gap-2">
              <Button variant="ghost" asChild className="h-auto px-2 py-1 hidden md:flex flex-col items-center gap-0.5 text-muted-foreground hover:bg-accent/10 hover:text-accent-foreground">
                <Link href="/my-items" title="My Items">
                  <Package className="h-5 w-5" />
                  <span className="text-xs font-medium">My Items</span>
                </Link>
              </Button>
              <Button variant="ghost" asChild className="h-auto px-2 py-1 relative mr-2 hidden md:flex flex-col items-center gap-0.5 text-muted-foreground hover:bg-accent/10 hover:text-accent-foreground">
                <Link href="/inbox" title="Inbox">
                  {hasNotifications && (
                    <div className="absolute top-0 right-0 flex h-4 w-4 items-center justify-center rounded-full bg-destructive text-xs text-destructive-foreground">
                        {notificationCount}
                    </div>
                  )}
                  <Inbox className="h-5 w-5" />
                  <span className="text-xs font-medium">Inbox</span>
                </Link>
              </Button>
               <Notifications />
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="relative h-8 w-8 rounded-full">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={userProfile?.profilePictureUrl || user.photoURL || undefined} alt={userProfile?.username || user.displayName || 'User'} />
                      <AvatarFallback>{getAvatarFallback(userProfile?.username || user.displayName)}</AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56 bg-popover text-popover-foreground border-border" align="end" forceMount>
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-medium leading-none">{userProfile?.username || user.displayName}</p>
                      <p className="text-xs leading-none text-muted-foreground">{user.email}</p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild className="focus:bg-accent focus:text-accent-foreground">
                    <Link href={`/profile/${user.uid}`}><UserIcon className="mr-2 h-4 w-4" /> Profile</Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout} className="focus:bg-accent focus:text-accent-foreground">
                    <LogOut className="mr-2 h-4 w-4" />
                    Log out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          ) : (
            <div className="hidden md:flex items-center gap-2">
              <Button variant="ghost" asChild className="text-foreground hover:bg-accent/10">
                <Link href="/login">Log In</Link>
              </Button>
              <Button asChild className="bg-primary text-primary-foreground hover:bg-primary/90">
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
