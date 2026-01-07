
'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { LogOut, User as UserIcon } from 'lucide-react';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetClose,
} from "@/components/ui/sheet"
import { useUser, useAuth, useDoc, useFirestore } from '@/firebase';
import { signOut } from 'firebase/auth';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { useRouter } from 'next/navigation';
import { useMemoFirebase } from '@/firebase/provider';
import { UserProfile } from '@/lib/types';
import { doc } from 'firebase/firestore';
import { ThemeToggle } from '../ui/theme-toggle';
import BackButton from './back-button';
import { Separator } from '../ui/separator';


const Logo = () => (
    <Link href="/" className="flex items-center gap-3 text-xl font-bold text-foreground">
        <div className="relative w-9 h-9">
            {/* Golden Rim */}
            <div className="absolute inset-0 rounded-full bg-gradient-to-br from-yellow-300 to-amber-500"></div>
            {/* Frosted Glass Circle */}
            <div className="absolute inset-0.5 rounded-full bg-white/30 dark:bg-slate-800/50 backdrop-blur-sm flex items-center justify-center">
                {/* 3D Glossy Arrows */}
                 <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="text-slate-700 dark:text-slate-300 transform rotate-90">
                    <path d="M16.88 1.12L16.42 1.58L18.84 4H10C5.58 4 2 7.58 2 12C2 16.42 5.58 20 10 20H18V22H10C4.48 22 0 17.52 0 12C0 6.48 4.48 2 10 2H18.84L16.42 4.42L16.88 4.88L20.76 1L16.88 1.12Z" fill="url(#paint0_linear_13_94)" transform="translate(1.5, -1)"/>
                    <path d="M7.12 22.88L7.58 22.42L5.16 20H14C18.42 20 22 16.42 22 12C22 7.58 18.42 4 14 4H6V2H14C19.52 2 24 6.48 24 12C24 17.52 19.52 22 14 22H5.16L7.58 19.58L7.12 19.12L3.24 23L7.12 22.88Z" fill="url(#paint1_linear_13_94)" transform="translate(-1.5, 1)"/>
                    <defs>
                        <linearGradient id="paint0_linear_13_94" x1="10" y1="2" x2="10" y2="22" gradientUnits="userSpaceOnUse">
                            <stop stopColor="currentColor" stopOpacity="0.8"/>
                            <stop offset="1" stopColor="currentColor" stopOpacity="0.3"/>
                        </linearGradient>
                         <linearGradient id="paint1_linear_13_94" x1="14" y1="2" x2="14" y2="22" gradientUnits="userSpaceOnUse">
                            <stop stopColor="currentColor" stopOpacity="0.9"/>
                            <stop offset="1" stopColor="currentColor" stopOpacity="0.5"/>
                        </linearGradient>
                    </defs>
                </svg>
            </div>
        </div>
        <span className="whitespace-nowrap text-2xl font-light tracking-wider text-slate-800 dark:text-slate-200">SwapCircle</span>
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

  const getAvatarFallback = (name?: string | null) => {
    if (!name) return 'U';
    const initials = name.split(' ').map(n => n[0]).join('');
    return initials.slice(0, 2).toUpperCase();
  }


  return (
    <header className="bg-card/80 border-b border-border sticky top-0 z-50 backdrop-blur-sm">
      <div className="container mx-auto grid grid-cols-3 h-20 items-center px-4 md:px-6">
        <div className='flex items-center gap-2 justify-start'>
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
              <ThemeToggle />
              <Sheet>
                <SheetTrigger asChild>
                  <Button variant="ghost" className="relative h-8 w-8 rounded-full">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={userProfile?.profilePictureUrl || user.photoURL || undefined} alt={userProfile?.username || user.displayName || 'User'} />
                      <AvatarFallback>{getAvatarFallback(userProfile?.username || user.displayName)}</AvatarFallback>
                    </Avatar>
                  </Button>
                </SheetTrigger>
                <SheetContent className="w-[300px] sm:w-[400px] bg-popover text-popover-foreground border-border">
                  <SheetHeader>
                    <SheetTitle>My Account</SheetTitle>
                  </SheetHeader>
                  <div className="py-4">
                     <div className="flex flex-col space-y-1 font-normal mb-4">
                      <p className="text-sm font-medium leading-none">{userProfile?.username || user.displayName}</p>
                      <p className="text-xs leading-none text-muted-foreground">{user.email}</p>
                    </div>
                    <Separator />
                    <div className="flex flex-col gap-2 mt-4">
                       <SheetClose asChild>
                         <Button variant="ghost" className="justify-start border p-2" asChild>
                            <Link href={`/profile/${user.uid}`} className="flex items-center"><UserIcon className="mr-2 h-4 w-4" /> Profile</Link>
                          </Button>
                       </SheetClose>
                       <SheetClose asChild>
                          <Button variant="ghost" onClick={handleLogout} className="justify-start flex items-center border p-2">
                            <LogOut className="mr-2 h-4 w-4" />
                            Log out
                          </Button>
                       </SheetClose>
                    </div>
                  </div>
                </SheetContent>
              </Sheet>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <Button variant="ghost" asChild className="text-foreground hover:bg-accent/10 rounded-full">
                <Link href="/login">Log In</Link>
              </Button>
              <Button asChild className="bg-primary text-primary-foreground hover:bg-primary/90 rounded-full">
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
