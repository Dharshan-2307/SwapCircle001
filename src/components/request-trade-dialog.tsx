'use client';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Item, UserProfile } from "@/lib/types";
import { useUser, useCollection, useFirestore } from "@/firebase";
import { collection, query, where, addDoc, serverTimestamp } from "firebase/firestore";
import { useMemoFirebase } from "@/firebase/provider";
import { useState } from "react";
import Image from "next/image";
import { Card, CardContent } from "./ui/card";
import { cn } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";
import { useRouter } from "next/navigation";
import { PlusCircle } from "lucide-react";
import Link from "next/link";
import { addDocumentNonBlocking } from "@/firebase/non-blocking-updates";

type RequestTradeDialogProps = {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  receiverItem: Item;
  receiver: UserProfile;
};

export default function RequestTradeDialog({ isOpen, onOpenChange, receiverItem, receiver }: RequestTradeDialogProps) {
  const { user } = useUser();
  const firestore = useFirestore();
  const router = useRouter();
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const userItemsQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(collection(firestore, "items"), where("ownerId", "==", user.uid));
  }, [firestore, user]);

  const { data: userItems, isLoading } = useCollection<Item>(userItemsQuery);

  const handleProposeTrade = async () => {
    if (!user || !selectedItemId) return;
    setIsSubmitting(true);
    
    const proposerItem = userItems?.find(item => item.id === selectedItemId);

    if (!proposerItem) {
        toast({ variant: "destructive", title: "Error", description: "Selected item not found." });
        setIsSubmitting(false);
        return;
    }

    try {
        const tradesCollection = collection(firestore, "trades");
        await addDocumentNonBlocking(tradesCollection, {
            proposerId: user.uid,
            proposerUsername: user.displayName || user.email,
            proposerItemId: proposerItem.id,
            proposerItemName: proposerItem.name,
            proposerItemImageUrl: proposerItem.imageUrl,
            proposerItem,
            receiverId: receiver.id,
            receiverUsername: receiver.username,
            receiverItemId: receiverItem.id,
            receiverItemName: receiverItem.name,
            receiverItemImageUrl: receiverItem.imageUrl,
            receiverItem,
            status: "pending",
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
        });
        toast({ title: "Success!", description: "Your trade request has been sent." });
        onOpenChange(false);
        router.push("/inbox");

    } catch (error: any) {
        toast({ variant: "destructive", title: "Error", description: `Could not send trade request: ${error.message}` });
    } finally {
        setIsSubmitting(false);
    }
  };


  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Request a Trade</DialogTitle>
          <DialogDescription>
            Choose one of your items to offer in exchange for{" "}
            <span className="font-semibold text-foreground">{receiverItem.name}</span>.
          </DialogDescription>
        </DialogHeader>
        
        <div className="max-h-[50vh] overflow-y-auto p-1 -mx-1">
          {isLoading && <p>Loading your items...</p>}
          {!isLoading && userItems && userItems.length > 0 ? (
             <div className="grid grid-cols-2 gap-4">
                {userItems.map(item => (
                    <Card 
                        key={item.id} 
                        onClick={() => setSelectedItemId(item.id)}
                        className={cn(
                            "cursor-pointer transition-all",
                            selectedItemId === item.id ? "ring-2 ring-primary ring-offset-2" : "ring-0"
                        )}
                    >
                        <CardContent className="p-2">
                           <Image src={item.imageUrl} alt={item.name} width={200} height={150} className="w-full h-24 object-cover rounded-md" />
                           <p className="text-sm font-medium truncate mt-2">{item.name}</p>
                        </CardContent>
                    </Card>
                ))}
             </div>
          ) : (
            <div className="text-center py-8">
                <p className="text-muted-foreground mb-4">You have no items to trade.</p>
                <Button asChild>
                    <Link href="/items/new"><PlusCircle className="mr-2"/> List a New Item</Link>
                </Button>
            </div>
          )}
        </div>

        <DialogFooter>
            <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button 
                onClick={handleProposeTrade} 
                disabled={!selectedItemId || isSubmitting}
            >
                {isSubmitting ? 'Sending Request...' : 'Propose Trade'}
            </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
