
'use client';

import { Trade, Message } from "@/lib/types";
import Image from "next/image";
import { Card, CardContent } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Send, ArrowRightLeft, CheckCircle, Star, MessageSquareOff } from "lucide-react";
import { useCollection, useFirestore } from "@/firebase";
import { collection, query, orderBy, addDoc, serverTimestamp, doc, writeBatch } from "firebase/firestore";
import { useMemoFirebase } from "@/firebase/provider";
import { useState } from "react";
import { ScrollArea } from "./ui/scroll-area";
import { cn } from "@/lib/utils";
import { addDocumentNonBlocking } from "@/firebase/non-blocking-updates";
import { useToast } from "@/hooks/use-toast";
import ReviewDialog from "./review-dialog";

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

    const { data: messages, isLoading } = useCollection<Message>(messagesQuery);
    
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

    const handleCompleteTrade = async () => {
        if (!firestore) return;
        
        const batch = writeBatch(firestore);

        const tradeRef = doc(firestore, 'trades', trade.id);
        batch.update(tradeRef, { status: 'completed', updatedAt: serverTimestamp() });
        
        const proposerItemRef = doc(firestore, 'items', trade.proposerItemId);
        batch.update(proposerItemRef, { status: 'traded' });

        const receiverItemRef = doc(firestore, 'items', trade.receiverItemId);
        batch.update(receiverItemRef, { status: 'traded' });
        
        try {
            await batch.commit();
            toast({ title: "Trade Completed! ✅", description: "You can now leave a review for the other user." });
        } catch (error: any) {
            toast({ variant: "destructive", title: "Error", description: "Could not complete the trade. Please try again." });
            console.error("Error completing trade: ", error);
        }
    };
    
    const isReceiver = currentUserId === trade.receiverId;
    const isProposer = currentUserId === trade.proposerId;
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
                return '';
        }
    }

    return (
        <>
            <ReviewDialog
                isOpen={isReviewDialogOpen}
                onOpenChange={setReviewDialogOpen}
                trade={trade}
                currentUser={{ uid: currentUserId, displayName: isProposer ? trade.proposerUsername : trade.receiverUsername }}
                otherUser={otherUser as {id: string, username: string}} // Casting because it's guaranteed to have these
            />
            <div className="flex flex-col h-full">
                <header className="p-4 border-b">
                    <Card>
                        <CardContent className="p-4 flex items-center justify-between">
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
                    {trade.status === 'pending' && isReceiver && (
                        <div className="flex gap-2 mt-4">
                            <Button className="flex-1" onClick={() => onAccept(trade)}>✅ Accept Trade</Button>
                            <Button variant="destructive" className="flex-1" onClick={() => onReject(trade)}>❌ Reject</Button>
                        </div>
                    )}
                    {trade.status === 'accepted' && (
                        <div className="flex gap-2 mt-4">
                            <Button className="flex-1" variant="secondary" onClick={handleCompleteTrade}>
                                <CheckCircle className="mr-2 h-4 w-4" />
                                Mark as Completed
                            </Button>
                        </div>
                    )}
                    {trade.status === 'completed' && (
                         <div className="flex gap-2 mt-4">
                            <Button className="flex-1" variant="outline" disabled>Trade Completed!</Button>
                            {!hasUserReviewed ? (
                                 <Button className="flex-1" onClick={() => setReviewDialogOpen(true)}>
                                    <Star className="mr-2 h-4 w-4" />
                                     Leave a Review
                                 </Button>
                            ) : (
                                <Button className="flex-1" variant="secondary" disabled>Review Submitted</Button>
                            )}
                        </div>
                    )}
                    {trade.status === 'rejected' && <Button className="w-full mt-4" variant="destructive" disabled>❌ Trade Rejected</Button>}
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
                        {isLoading && <p>Loading messages...</p>}
                    </div>
                </ScrollArea>
                
                <footer className="p-4 border-t">
                    {trade.status === 'accepted' ? (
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
