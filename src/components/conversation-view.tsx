
'use client';

import { Trade, Message } from "@/lib/types";
import Image from "next/image";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Send, ArrowRightLeft, CheckCircle, Star, MessageSquareOff, CalendarDays, Undo2, Hourglass } from "lucide-react";
import { useFirestore, useCollection } from "@/firebase";
import { collection, query, orderBy, addDoc, serverTimestamp, doc, writeBatch, getDoc } from "firebase/firestore";
import { useMemoFirebase } from "@/firebase/provider";
import { useState } from "react";
import { ScrollArea } from "./ui/scroll-area";
import { cn } from "@/lib/utils";
import { addDocumentNonBlocking, updateDocumentNonBlocking } from "@/firebase/non-blocking-updates";
import { useToast } from "@/hooks/use-toast";
import ReviewDialog from "./review-dialog";
import { Badge } from "./ui/badge";

type ConversationViewProps = {
    trade: Trade;
    currentUserId: string;
    onAccept: (trade: Trade) => void;
    onReject: (trade: Trade) => void;
};

export default function ConversationView({ trade, currentUserId, onAccept, onReject }: ConversationViewProps) {
    const firestore = useFirestore();
    const [newMessage, setNewMessage] = useState("");
    const [isReviewDialogOpen, setReviewDialogOpen] = useState(false);
    const { toast } = useToast();

    const messagesQuery = useMemoFirebase(() => {
        return query(
            collection(firestore, 'trades', trade.id, 'messages'),
            orderBy('createdAt', 'asc')
        );
    }, [firestore, trade.id]);

    const { data: messages } = useCollection<Message>(messagesQuery);
    const messagesCollection = useMemoFirebase(() => collection(firestore, 'trades', trade.id, 'messages'), [firestore, trade.id]);

    const handleSendMessage = () => {
        if (!newMessage.trim()) return;
        
        addDocumentNonBlocking(messagesCollection, {
            tradeId: trade.id,
            senderId: currentUserId,
            text: newMessage.trim(),
            createdAt: serverTimestamp(),
        });

        setNewMessage("");
    };

    const isProposer = currentUserId === trade.proposerId;
    const userRoleField = isProposer ? 'proposer' : 'receiver';
    const otherUserRoleField = isProposer ? 'receiver' : 'proposer';


    const handleStartSwap = async () => {
        if (!firestore) return;
        const tradeRef = doc(firestore, 'trades', trade.id);

        const alreadyAgreed = trade[`${userRoleField}AgreedStart`];
        if (alreadyAgreed) {
            toast({ title: "Already Confirmed", description: "You've already confirmed the start of this swap." });
            return;
        }
        
        const tradeDoc = await getDoc(tradeRef);
        if (!tradeDoc.exists()) {
            toast({ variant: "destructive", title: "Error", description: "Trade not found." });
            return;
        }
        const currentTradeData = tradeDoc.data() as Trade;
        const otherUserAgreed = currentTradeData[`${otherUserRoleField}AgreedStart`];

        if (otherUserAgreed) {
            // This is the second user to agree. Start the swap.
            const batch = writeBatch(firestore);
            batch.update(tradeRef, { 
                status: 'on-loan', 
                [`${userRoleField}AgreedStart`]: true,
                updatedAt: serverTimestamp() 
            });
            const proposerItemRef = doc(firestore, 'items', trade.proposerItemId);
            batch.update(proposerItemRef, { status: 'on-loan' });
            const receiverItemRef = doc(firestore, 'items', trade.receiverItemId);
            batch.update(receiverItemRef, { status: 'on-loan' });

            try {
                await batch.commit();
                toast({ title: "Swap Period Started! 🚀", description: "The swap is now active." });
            } catch (error) {
                toast({ variant: "destructive", title: "Error", description: "Could not start the swap." });
            }
        } else {
            // This is the first user to agree. Just mark their confirmation.
            updateDocumentNonBlocking(tradeRef, { [`${userRoleField}AgreedStart`]: true, updatedAt: serverTimestamp() });
            toast({ title: "Confirmation Sent!", description: "Waiting for the other user to confirm the swap start." });
        }
    };
    
    const handlePermanentComplete = async () => {
        if (!firestore) return;
        const tradeRef = doc(firestore, 'trades', trade.id);
        
        const tradeDoc = await getDoc(tradeRef);
        if (!tradeDoc.exists()) {
            toast({ variant: "destructive", title: "Error", description: "Trade not found." });
            return;
        }
        const currentTradeData = tradeDoc.data() as Trade;
        
        const alreadyAgreed = currentTradeData[`${userRoleField}AgreedStart`];
        if (alreadyAgreed) {
            toast({ title: "Already Confirmed", description: "You've already confirmed this trade as complete." });
            return;
        }

        const otherUserAgreed = currentTradeData[`${otherUserRoleField}AgreedStart`];
        
        if (otherUserAgreed) {
            // This is the second user to agree. Finalize the trade.
            const batch = writeBatch(firestore);
            
            // 1. Create entry in tradeHistory
            const historyRef = doc(firestore, 'tradeHistory', trade.id);
            const historyData = {
                ...currentTradeData,
                tradeId: trade.id,
                status: 'completed',
                movedAt: serverTimestamp()
            };
            batch.set(historyRef, historyData);

            // 2. Update item statuses
            const proposerItemRef = doc(firestore, 'items', trade.proposerItemId);
            batch.update(proposerItemRef, { status: 'traded' });
            const receiverItemRef = doc(firestore, 'items', trade.receiverItemId);
            batch.update(receiverItemRef, { status: 'traded' });

            // 3. Delete original trade doc
            batch.delete(tradeRef);
            
            try {
                await batch.commit();
                toast({ title: "Trade Completed! ✅", description: "This trade has been moved to your history. You can now leave a review." });
            } catch (error: any) {
                toast({ variant: "destructive", title: "Error", description: "Could not update the trade. Please try again." });
                console.error("Error completing trade: ", error);
            }
        } else {
            // This is the first user to agree. Mark their confirmation.
            updateDocumentNonBlocking(tradeRef, { [`${userRoleField}AgreedStart`]: true, updatedAt: serverTimestamp() });
            toast({ title: "Confirmation Sent!", description: "Waiting for the other user to mark the trade as complete." });
        }
    }


    const handleReturn = async () => {
        if (!firestore) return;
        const tradeRef = doc(firestore, 'trades', trade.id);

        const tradeDoc = await getDoc(tradeRef);
        if (!tradeDoc.exists()) {
            toast({ variant: "destructive", title: "Error", description: "Trade not found." });
            return;
        }
        const currentTradeData = tradeDoc.data() as Trade;

        const alreadyAgreed = currentTradeData[`${userRoleField}AgreedReturn`];
        if(alreadyAgreed) {
            toast({ title: "Already Confirmed", description: "You've already confirmed the item return." });
            return;
        }

        const otherUserAgreed = currentTradeData[`${otherUserRoleField}AgreedReturn`];

        if (otherUserAgreed) {
            // Second user confirms return. Finalize the trade.
             const batch = writeBatch(firestore);
            
            // 1. Create entry in tradeHistory
            const historyRef = doc(firestore, 'tradeHistory', trade.id);
            const historyData = {
                ...currentTradeData,
                tradeId: trade.id,
                status: 'completed',
                movedAt: serverTimestamp()
            };
            batch.set(historyRef, historyData);

            // 2. Update item statuses to available
            const proposerItemRef = doc(firestore, 'items', trade.proposerItemId);
            batch.update(proposerItemRef, { status: 'available' });
            const receiverItemRef = doc(firestore, 'items', trade.receiverItemId);
            batch.update(receiverItemRef, { status: 'available' });

            // 3. Delete original trade doc
            batch.delete(tradeRef);

            try {
                await batch.commit();
                toast({ title: "Items Returned!", description: "The swap is now complete. You can leave a review." });
            } catch (e) {
                 toast({ variant: 'destructive', title: 'Error', description: 'Could not finalize the return.' });
            }
        } else {
            // First user to confirm return. Update status to 'return-pending'.
            updateDocumentNonBlocking(tradeRef, { [`${userRoleField}AgreedReturn`]: true, status: 'return-pending', updatedAt: serverTimestamp() });
            toast({ title: "Return Confirmed", description: "Waiting for the other user to confirm the return." });
        }
    };


    const isReceiver = currentUserId === trade.receiverId;
    const otherUser = isProposer ? { id: trade.receiverId, username: trade.receiverUsername } : { id: trade.proposerId, username: trade.proposerUsername };
    const hasUserReviewed = (isProposer && trade.reviewedByProposer) || (isReceiver && trade.reviewedByReceiver);

    const getChatDisabledMessage = () => {
        switch (trade.status) {
            case 'pending':
                return 'Chat will be available once the trade is accepted.';
            case 'rejected':
                return 'This trade was rejected. Chat is disabled.';
            case 'completed':
                return 'This trade is complete. Chat is now closed.';
            default:
                return 'Chat is enabled for this trade.';
        }
    };
    
    const userAgreedStart = !!trade[`${userRoleField}AgreedStart`];
    const otherUserAgreedStart = !!trade[`${otherUserRoleField}AgreedStart`];
    
    const userAgreedReturn = !!trade[`${userRoleField}AgreedReturn`];
    
    const getStartButtonState = () => {
        if (userAgreedStart) {
            return { text: "Waiting for other user...", disabled: true, icon: <Hourglass className="mr-2 h-4 w-4 animate-spin" /> };
        }
        if (otherUserAgreedStart) {
            return { text: "Confirm Swap Start", disabled: false, icon: <CheckCircle className="mr-2 h-4 w-4" /> };
        }
        return { text: "Start Swap Period", disabled: false, icon: <CheckCircle className="mr-2 h-4 w-4" /> };
    }

    const getPermanentCompleteButtonState = () => {
        if (userAgreedStart) {
            return { text: "Waiting for other user...", disabled: true, icon: <Hourglass className="mr-2 h-4 w-4 animate-spin" /> };
        }
        if (otherUserAgreedStart) {
            return { text: "Confirm Completion", disabled: false, icon: <CheckCircle className="mr-2 h-4 w-4" /> };
        }
        return { text: "Mark as Completed", disabled: false, icon: <CheckCircle className="mr-2 h-4 w-4" /> };
    }
    
    const getReturnButtonState = () => {
        if (userAgreedReturn) {
            return { text: "Waiting for other user...", disabled: true, icon: <Hourglass className="mr-2 h-4 w-4 animate-spin" /> };
        }
        return { text: "Confirm Item Return", disabled: false, icon: <Undo2 className="mr-2 h-4 w-4" /> };
    }


    const renderActionButton = () => {
        switch (trade.status) {
            case 'pending':
                if (isReceiver) {
                    return (
                        <div className="flex gap-2 mt-4">
                            <Button className="flex-1" onClick={() => onAccept(trade)}>✅ Accept Trade</Button>
                            <Button variant="destructive" className="flex-1" onClick={() => onReject(trade)}>❌ Reject</Button>
                        </div>
                    );
                }
                return <Button className="w-full mt-4" variant="outline" disabled>Request Sent</Button>

            case 'accepted':
                if (trade.tradeType === 'permanent') {
                    const { text, disabled, icon } = getPermanentCompleteButtonState();
                    return (
                        <Button className="flex-1" variant="secondary" onClick={handlePermanentComplete} disabled={disabled}>
                            {icon}
                            {text}
                        </Button>
                    );
                }
                // Temporary swap logic
                const { text: startText, disabled: startDisabled, icon: startIcon } = getStartButtonState();
                return (
                    <Button className="flex-1" variant="secondary" onClick={handleStartSwap} disabled={startDisabled}>
                        {startIcon}
                        {startText}
                    </Button>
                );
            
            case 'on-loan':
                 const { text: returnText, disabled: returnDisabled, icon: returnIcon } = getReturnButtonState();
                 return (
                    <Button className="flex-1" variant="secondary" onClick={handleReturn} disabled={returnDisabled}>
                        {returnIcon}
                        {returnText}
                    </Button>
                );

            case 'return-pending':
                 const { text: pendingReturnText, disabled: pendingReturnDisabled, icon: pendingReturnIcon } = getReturnButtonState();
                return (
                    <Button className="flex-1" variant="secondary" onClick={handleReturn} disabled={pendingReturnDisabled}>
                        {pendingReturnIcon}
                        {pendingReturnText}
                    </Button>
                );

            case 'completed':
                return (
                     <div className="flex gap-2 mt-4">
                        {!hasUserReviewed ? (
                             <Button className="flex-1" onClick={() => setReviewDialogOpen(true)}>
                                <Star className="mr-2 h-4 w-4" />
                                 Leave a Review
                             </Button>
                        ) : (
                            <Button className="flex-1" variant="secondary" disabled>Review Submitted</Button>
                        )}
                    </div>
                );

            case 'rejected':
                return <Button className="w-full mt-4" variant="destructive" disabled>❌ Trade Rejected</Button>;
            
            default:
                return null;
        }
    }


    return (
        <>
            <ReviewDialog
                isOpen={isReviewDialogOpen}
                onOpenChange={setReviewDialogOpen}
                trade={trade}
                currentUser={{ uid: currentUserId, displayName: isProposer ? trade.proposerUsername : trade.receiverUsername }}
                otherUser={otherUser as {id: string, username: string}}
            />
            <div className="flex flex-col h-full">
                <header className="p-4 border-b">
                     <Card>
                        <CardHeader className="p-4">
                           <div className="flex justify-between items-start">
                                <div>
                                    <CardTitle className="capitalize">{trade.tradeType} Trade</CardTitle>
                                    <CardDescription>Proposed on {new Date(trade.createdAt.seconds * 1000).toLocaleDateString()}</CardDescription>
                                </div>
                                {trade.tradeType === 'temporary' && (
                                     <Badge variant="outline" className="flex items-center gap-2">
                                        <CalendarDays className="h-4 w-4" />
                                        {trade.durationDays} day swap
                                    </Badge>
                                )}
                           </div>
                        </CardHeader>
                        <CardContent className="p-4 pt-0 flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <Image src={trade.receiverItem.imageUrl} alt={trade.receiverItem.name} width={50} height={50} className="rounded-md object-cover"/>
                                <div>
                                    <p className="text-sm">Their Item</p>
                                    <p className="font-semibold">{trade.receiverItem.name}</p>
                                </div>
                            </div>
                            <ArrowRightLeft className="h-6 w-6 text-primary mx-4" />
                            <div className="flex items-center gap-2">
                                <Image src={trade.proposerItem.imageUrl} alt={trade.proposerItem.name} width={50} height={50} className="rounded-md object-cover"/>
                                <div>
                                    <p className="text-sm">{isProposer ? "Your Offer" : "Their Offer"}</p>
                                    <p className="font-semibold">{trade.proposerItem.name}</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                    <div className="flex gap-2 mt-4">
                       {renderActionButton()}
                    </div>
                </header>

                <ScrollArea className="flex-1 p-4">
                    <div className="space-y-4">
                        {messages?.map(message => (
                            <div key={message.id} className={cn("flex", message.senderId === currentUserId ? "justify-end" : "justify-start")}>
                                <div className={cn("rounded-lg px-4 py-2 max-w-sm", message.senderId === currentUserId ? "bg-primary text-primary-foreground" : "bg-muted")}>
                                    <p>{message.text}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </ScrollArea>
                
                <footer className="p-4 border-t">
                    {trade.status === 'accepted' || trade.status === 'on-loan' || trade.status === 'return-pending' ? (
                        <div className="flex items-center gap-2">
                            <Input 
                                placeholder="Type your message..." 
                                value={newMessage}
                                onChange={e => setNewMessage(e.target.value)}
                                onKeyPress={e => e.key === 'Enter' && handleSendMessage()}
                            />
                            <Button onClick={handleSendMessage}><Send /></Button>
                        </div>
                    ) : (
                         <div className="flex items-center justify-center gap-2 text-muted-foreground bg-muted p-3 rounded-md">
                            <MessageSquareOff className="h-5 w-5" />
                            <p className="text-sm font-medium">{getChatDisabledMessage()}</p>
                        </div>
                    )}
                </footer>
            </div>
        </>
    );
}
