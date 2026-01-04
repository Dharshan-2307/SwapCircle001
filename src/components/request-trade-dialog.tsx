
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
import { useUser, useCollection, useFirestore, addDocumentNonBlocking } from "@/firebase";
import { collection, query, where, serverTimestamp, getDocs, or } from "firebase/firestore";
import { useMemoFirebase } from "@/firebase/provider";
import { useState, useMemo } from "react";
import Image from "next/image";
import { Card, CardContent } from "./ui/card";
import { cn } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";
import { useRouter } from "next/navigation";
import { PlusCircle } from "lucide-react";
import Link from "next/link";
import { Textarea } from "./ui/textarea";
import { Label } from "@/components/ui/label";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";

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
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const userItemsQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(collection(firestore, "items"), where("ownerId", "==", user.uid), where("status", "==", "available"));
  }, [firestore, user]);

  const { data: allUserItems, isLoading } = useCollection<Item>(userItemsQuery);

  const receiverTradePreference = receiverItem.tradePreference || 'permanent';

  const compatibleUserItems = useMemo(() => {
    if (!allUserItems) return [];
    return allUserItems.filter(item => (item.tradePreference || 'permanent') === receiverTradePreference);
  }, [allUserItems, receiverTradePreference]);


  const tradesCollection = useMemoFirebase(() => collection(firestore, 'trades'), [firestore]);

  const handleProposeTrade = async () => {
    if (!user || !selectedItemId || !tradesCollection || !firestore) return;

    const proposerItem = compatibleUserItems?.find(item => item.id === selectedItemId);

    if (!proposerItem) {
        toast({ variant: "destructive", title: "Error", description: "Selected item not found." });
        return;
    }
    
    setIsSubmitting(true);

    try {
        // Firestore doesn't support complex OR queries on different fields.
        // We must perform two separate queries and merge the results.
        const q1 = query(
            tradesCollection,
            where('proposerItemId', '==', proposerItem.id),
            where('receiverItemId', '==', receiverItem.id)
        );
        const q2 = query(
            tradesCollection,
            where('proposerItemId', '==', receiverItem.id),
            where('receiverItemId', '==', proposerItem.id)
        );

        const [snapshot1, snapshot2] = await Promise.all([getDocs(q1), getDocs(q2)]);
        
        const existingTrades = [...snapshot1.docs, ...snapshot2.docs].map(doc => doc.data());

        const activeExistingTrade = existingTrades.find(trade => 
            ['pending', 'accepted', 'on-loan'].includes(trade.status)
        );

        if (activeExistingTrade) {
            toast({
                variant: "destructive",
                title: "Trade Already Exists",
                description: "An active trade for these items already exists.",
            });
            setIsSubmitting(false);
            return;
        }

        const tradeDoc: any = {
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
            reviewedByProposer: false,
            reviewedByReceiver: false,
            tradeType: receiverTradePreference,
            participants: [user.uid, receiver.id],
        };
        
        if (receiverTradePreference === 'temporary') {
            tradeDoc.durationDays = receiverItem.loanDurationDays;
            tradeDoc.proposerReturned = false;
            tradeDoc.receiverReturned = false;
        }

        const newTradePromise = addDocumentNonBlocking(tradesCollection, tradeDoc);

        newTradePromise.then(newTradeRef => {
            if (newTradeRef && message.trim()) {
                const messagesCollection = collection(firestore, 'trades', newTradeRef.id, 'messages');
                addDocumentNonBlocking(messagesCollection, {
                    tradeId: newTradeRef.id,
                    senderId: user.uid,
                    text: message.trim(),
                    createdAt: serverTimestamp(),
                });
            }
            
            if (newTradeRef) {
              toast({ title: "✅ Trade Request Sent", description: `We have notified ${receiver.username}.` });
              onOpenChange(false);
              router.push("/inbox");
            } else {
               setIsSubmitting(false);
            }
        }).catch(() => {
            setIsSubmitting(false);
        });

    } catch (error) {
        console.error("Error checking for existing trades:", error);
        toast({ variant: "destructive", title: "Error", description: "Could not check for existing trades. Please try again." });
        setIsSubmitting(false);
    }
  };


  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Request Trade with {receiver.username}</DialogTitle>
          <VisuallyHidden>
            <DialogDescription>
                Propose a trade for {receiverItem.name}. Select one of your items to offer in exchange.
            </DialogDescription>
          </VisuallyHidden>
        </DialogHeader>
        
        <div className="space-y-4">
            <div>
                <Label>You are requesting:</Label>
                 <p className="text-sm text-muted-foreground mt-1">
                    <span className="font-semibold text-foreground">{receiverItem.name}</span> (a {receiverTradePreference} swap)
                </p>
                 {receiverTradePreference === 'temporary' && <p className="text-xs text-muted-foreground">Proposed duration: {receiverItem.loanDurationDays} days.</p>}

            </div>
            <div>
                <Label>Select an item to offer:</Label>
                <p className="text-sm text-muted-foreground mt-1">
                    Only your items listed for a <span className="font-semibold">{receiverTradePreference}</span> swap are shown.
                </p>
                <div className="max-h-[30vh] overflow-y-auto p-1 -mx-1 mt-2">
                {isLoading && <p>Loading your items...</p>}
                {!isLoading && compatibleUserItems && compatibleUserItems.length > 0 ? (
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                        {compatibleUserItems.map(item => (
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
                        <p className="text-muted-foreground mb-4">You have no available items for a {receiverTradePreference} swap.</p>
                        <Button asChild>
                            <Link href="/items/new"><PlusCircle className="mr-2"/> List a New Item</Link>
                        </Button>
                    </div>
                )}
                </div>
            </div>
            <div>
                <Label htmlFor="message">Add an optional message:</Label>
                <Textarea 
                    id="message" 
                    placeholder={`Hi ${receiver.username}, I'd like to propose a trade...`}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="mt-2"
                />
            </div>
        </div>

        <DialogFooter>
            <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button 
                onClick={handleProposeTrade} 
                disabled={!selectedItemId || isSubmitting}
            >
                {isSubmitting ? 'Sending Request...' : 'Send Trade Request'}
            </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
