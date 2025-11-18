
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
import { Textarea } from "./ui/textarea";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "./ui/radio-group";
import { Input } from "./ui/input";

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
  const [tradeType, setTradeType] = useState<'permanent' | 'temporary'>('permanent');
  const [duration, setDuration] = useState<number | undefined>();

  const userItemsQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(collection(firestore, "items"), where("ownerId", "==", user.uid), where("status", "==", "available"));
  }, [firestore, user]);

  const { data: userItems, isLoading } = useCollection<Item>(userItemsQuery);
  const tradesCollection = useMemoFirebase(() => collection(firestore, 'trades'), [firestore]);

  const handleProposeTrade = async () => {
    if (!user || !selectedItemId || !tradesCollection) return;
    
    if (tradeType === 'temporary' && (!duration || duration <= 0)) {
        toast({ variant: "destructive", title: "Invalid Duration", description: "Please enter a valid number of days for the loan." });
        return;
    }

    const proposerItem = userItems?.find(item => item.id === selectedItemId);

    if (!proposerItem) {
        toast({ variant: "destructive", title: "Error", description: "Selected item not found." });
        return;
    }
    
    setIsSubmitting(true);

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
        tradeType: tradeType,
    };
    
    if (tradeType === 'temporary') {
        tradeDoc.durationDays = duration;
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
  };


  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Request Trade with {receiver.username}</DialogTitle>
          <DialogDescription>
            You are requesting to trade for <span className="font-semibold text-foreground">{receiverItem.name}</span>.
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4">
            <div className="space-y-2">
                <Label>Trade Type</Label>
                <RadioGroup defaultValue="permanent" value={tradeType} onValueChange={(value: 'permanent' | 'temporary') => setTradeType(value)}>
                    <div className="flex items-center space-x-2">
                        <RadioGroupItem value="permanent" id="permanent" />
                        <Label htmlFor="permanent">Permanent Swap</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                        <RadioGroupItem value="temporary" id="temporary" />
                        <Label htmlFor="temporary">Temporary Loan</Label>
                    </div>
                </RadioGroup>
            </div>
            
            {tradeType === 'temporary' && (
                <div className="space-y-2">
                    <Label htmlFor="duration">Loan Duration (in days)</Label>
                    <Input 
                        id="duration" 
                        type="number"
                        placeholder="e.g., 7" 
                        value={duration || ''}
                        onChange={(e) => setDuration(parseInt(e.target.value, 10))}
                        min="1"
                    />
                </div>
            )}

            <div>
                <Label>Select one of your items to offer in exchange:</Label>
                <div className="max-h-[30vh] overflow-y-auto p-1 -mx-1 mt-2">
                {isLoading && <p>Loading your items...</p>}
                {!isLoading && userItems && userItems.length > 0 ? (
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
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
                        <p className="text-muted-foreground mb-4">You have no available items to trade.</p>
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

    