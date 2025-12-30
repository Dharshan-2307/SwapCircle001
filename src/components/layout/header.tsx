
'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Repeat, LogOut, User as UserIcon, PlusCircle, Package, Search, HelpCircle, Home, Inbox, MoreHorizontal, X } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuGroup,
} from "@/components/ui/dropdown-menu"
import { useUser, useAuth, useDoc, useFirestore } from '@/firebase';
import { signOut } from 'firebase/auth';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { useRouter } from 'next/navigation';
import { Notifications } from './notifications';
import BackButton from './back-button';
import { useMemoFirebase } from '@/firebase/provider';
import { UserProfile } from '@/lib/types';
import { doc } from 'firebase/firestore';
import { Sheet, SheetContent, SheetTrigger, SheetClose, SheetTitle } from '@/components/ui/sheet';
import { Separator } from '../ui/separator';
import { VisuallyHidden } from '@radix-ui/react-visually-hidden';
import CinematicSwitch from '../ui/cinematic-glow-toggle';


const Logo = () => (
  <Link href="/" className="flex items-center gap-2 text-xl font-bold text-foreground">
    <Repeat className="h-6 w-6 text-primary" />
    <span className="whitespace-nowrap">SwapCircle</span>
  </Link>
);


const Header = () => {
  const { user, isUserLoading: isAuthLoading } = useUser();
  const auth = useAuth();
  const firestore = useFirestore();
  const router = useRouter();

  const userProfileRef = useMemoFirebase(() => {
    if (!user) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user]);

  const { data: userProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(userProfileRef);

  const isUserLoading = isAuthLoading || isProfileLoading;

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
  
  const userLinks = [
      { href: '/my-items', label: 'My Items', icon: Package },
      { href: '/inbox', label: 'Inbox', icon: Inbox },
  ]

  const getAvatarFallback = (name?: string | null) => {
    if (!name) return 'U';
    const initials = name.split(' ').map(n => n[0]).join('');
    return initials.slice(0, 2).toUpperCase();
  }


  return (
    <header className="bg-card/80 border-b border-border sticky top-0 z-50 backdrop-blur-sm">
      <div className="container mx-auto grid grid-cols-3 h-16 items-center px-4 md:px-6">
        <div className='flex items-center gap-2 justify-start'>
             <Sheet>
                <SheetTrigger asChild>
                    <Button variant="ghost" size="icon">
                        <MoreHorizontal className="h-6 w-6" />
                        <span className="sr-only">Open menu</span>
                    </Button>
                </SheetTrigger>
                <SheetContent side="left" className="w-[300px] sm:w-[400px] bg-popover text-popover-foreground border-r-border p-0">
                    <SheetTitle>
                        <VisuallyHidden>Sidebar Menu</VisuallyHidden>
                    </SheetTitle>
                    <div className="flex flex-col h-full">
                         <div className="p-4 border-b border-border">
                            <Logo />
                         </div>
                         <div className="flex-1 p-4 space-y-2">
                             {navLinks.map(link => (
                                 <SheetClose asChild key={link.href}>
                                    <Link href={link.href} className="flex items-center p-2 rounded-md text-lg font-medium hover:bg-accent hover:text-accent-foreground">
                                        <link.icon className="mr-3 h-5 w-5" /> 
                                        {link.label}
                                    </Link>
                                 </SheetClose>
                            ))}
                            {user && (
                                <>
                                    <Separator className="my-4" />
                                    {userLinks.map(link => (
                                        <SheetClose asChild key={link.href}>
                                            <Link href={link.href} className="flex items-center p-2 rounded-md text-lg font-medium hover:bg-accent hover:text-accent-foreground">
                                                <link.icon className="mr-3 h-5 w-5" /> 
                                                {link.label}
                                            </Link>
                                        </SheetClose>
                                    ))}
                                </>
                            )}
                         </div>
                    </div>
                </SheetContent>
             </Sheet>
            <BackButton />
        </div>
        
        <div className="flex justify-center">
            <Logo />
        </div>

        <div className="flex items-center gap-4 justify-end">
          {isUserLoading ? (
            <div className="flex items-center gap-4">
              <div className="h-8 w-20 animate-pulse rounded-md bg-muted" />
              <div className="h-8 w-8 animate-pulse rounded-full bg-muted" />
            </div>
          ) : user ? (
            <>
              <CinematicSwitch />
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
                   <DropdownMenuGroup>
                    <DropdownMenuItem asChild className="focus:bg-accent focus:text-accent-foreground">
                        <Link href={`/profile/${user.uid}`} className="flex items-center"><UserIcon className="mr-2 h-4 w-4" /> Profile</Link>
                    </DropdownMenuItem>
                   </DropdownMenuGroup>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout} className="focus:bg-accent focus:text-accent-foreground flex items-center">
                    <LogOut className="mr-2 h-4 w-4" />
                    Log out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Button variant="ghost" asChild className="text-foreground hover:bg-accent/10">
                <Link href="/login">Log In</Link>
              </Button>
              <Button asChild className="bg-primary text-primary-foreground hover:bg-primary/90">
                <Link href="/signup">Sign Up</Link>
              </Button>
            </div>
          )}
        </div>

      </div>
    </header>
  );
};

export default Header;
