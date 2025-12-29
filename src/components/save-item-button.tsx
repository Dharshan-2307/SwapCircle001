
'use client';

import { useState, useEffect } from 'react';
import { useUser, useFirestore } from '@/firebase';
import { doc, updateDoc, arrayUnion, arrayRemove, getDoc } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Bookmark } from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from '@/hooks/use-toast';
import { UserProfile } from '@/lib/types';

type SaveItemButtonProps = {
  itemId: string;
};

export default function SaveItemButton({ itemId }: SaveItemButtonProps) {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const [isSaved, setIsSaved] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const checkIfSaved = async () => {
      if (!user || !firestore) {
        setIsLoading(false);
        return;
      }
      try {
        const userRef = doc(firestore, 'users', user.uid);
        const userSnap = await getDoc(userRef);
        if (userSnap.exists()) {
          const userData = userSnap.data() as UserProfile;
          setIsSaved(userData.savedItems?.includes(itemId) || false);
        }
      } catch (error) {
        console.error("Error checking saved status:", error);
      } finally {
        setIsLoading(false);
      }
    };

    if (!isUserLoading) {
      checkIfSaved();
    }
  }, [user, isUserLoading, firestore, itemId]);

  const handleToggleSave = async (e: React.MouseEvent) => {
    e.preventDefault(); // Prevent navigation when clicking the button on a card
    e.stopPropagation();

    if (!user || !firestore) {
      toast({
        variant: 'destructive',
        title: 'Please log in',
        description: 'You need to be logged in to save items.',
      });
      return;
    }

    setIsLoading(true);
    const userRef = doc(firestore, 'users', user.uid);

    try {
      if (isSaved) {
        await updateDoc(userRef, {
          savedItems: arrayRemove(itemId),
        });
        toast({ title: 'Item removed from your wishlist.' });
        setIsSaved(false);
      } else {
        await updateDoc(userRef, {
          savedItems: arrayUnion(itemId),
        });
        toast({ title: 'Item added to your wishlist!' });
        setIsSaved(true);
      }
    } catch (error) {
      console.error('Error updating wishlist:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Could not update your wishlist. Please try again.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (isUserLoading) {
    return (
        <Button size="icon" variant="ghost" className="rounded-full bg-black/20" disabled>
            <Bookmark className="h-5 w-5 text-transparent" />
        </Button>
    )
  }

  return (
    <Button
      size="icon"
      variant="ghost"
      onClick={handleToggleSave}
      disabled={isLoading}
      className="rounded-full bg-black/40 text-white hover:bg-black/60 hover:text-white backdrop-blur-sm"
      aria-label={isSaved ? 'Unsave item' : 'Save item'}
    >
      {isLoading ? (
         <div className="w-4 h-4 border-2 border-t-transparent border-white rounded-full animate-spin" />
      ) : (
        <Bookmark
            className={cn(
            'h-5 w-5 transition-all',
            isSaved ? 'fill-amber-400 text-amber-400' : 'text-white'
            )}
        />
      )}
    </Button>
  );
}

    