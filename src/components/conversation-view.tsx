'use client';

import { Trade, Message } from "@/lib/types";
import Image from "next/image";
import { Card, CardContent } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Send, ArrowRightLeft } from "lucide-react";
import { useCollection, useFirestore } from "@/firebase";
import { collection, query, orderBy, addDoc, serverTimestamp } from "firebase/firestore";
import { useMemoFirebase } from "@/firebase/provider";
import { useState } from "react";
import { ScrollArea } from "./ui/scroll-area";
import { cn } from "@/lib/utils";
import { addDocumentNonBlocking } from "@/firebase/non-blocking-updates";

type ConversationViewProps = {
    trade: Trade;
    currentUserId: string;
    onTradeUpdate: (tradeId: string, status: 'accepted' | 'rejected' | 'completed') => void;
};

export default function ConversationView({ trade, currentUserId, onTradeUpdate }: ConversationViewProps) {
    const firestore = useFirestore();
    const [newMessage, setNewMessage] = useState("");

    const messagesQuery = useMemoFirebase(() => {
        return query(
            collection(firestore, 'trades', trade.id, 'messages'),
            orderBy('createdAt', 'asc')
        );
    }, [firestore, trade.id]);

    const { data: messages, isLoading } = useCollection<Message>(messagesQuery);
    
    const messagesCollection = useMemoFirebase(() => collection(firestore, 'trades', trade.id, 'messages'), [firestore, trade.id]);


    const handleSendMessage = async () => {
        if (!newMessage.trim()) return;
        
        await addDocumentNonBlocking(messagesCollection, {
            tradeId: trade.id,
            senderId: currentUserId,
            text: newMessage.trim(),
            createdAt: serverTimestamp(),
        });

        setNewMessage("");
    };

    const isReceiver = currentUserId === trade.receiverId;

    return (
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
                                <p className="text-sm">Your Offer</p>
                                <p className="font-semibold">{trade.proposerItem.name}</p>
                             </div>
                        </div>
                    </CardContent>
                </Card>
                {trade.status === 'pending' && isReceiver && (
                    <div className="flex gap-2 mt-4">
                        <Button className="flex-1" onClick={() => onTradeUpdate(trade.id, 'accepted')}>Accept Trade</Button>
                        <Button variant="destructive" className="flex-1" onClick={() => onTradeUpdate(trade.id, 'rejected')}>Reject Trade</Button>
                    </div>
                )}
                 {trade.status === 'accepted' && (
                    <div className="flex gap-2 mt-4">
                        <Button className="flex-1" variant="secondary" disabled>Trade Accepted! Decide how to exchange.</Button>
                        <Button onClick={() => onTradeUpdate(trade.id, 'completed')}>Mark as Completed</Button>
                    </div>
                 )}
                 {trade.status === 'rejected' && <Button className="w-full mt-4" variant="destructive" disabled>Trade Rejected</Button>}
                 {trade.status === 'completed' && <Button className="w-full mt-4" variant="secondary" disabled>Trade Completed</Button>}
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
            
            {(trade.status === 'pending' || trade.status === 'accepted') && (
                <footer className="p-4 border-t">
                    <div className="flex items-center gap-2">
                        <Input 
                            placeholder="Type your message..." 
                            value={newMessage}
                            onChange={e => setNewMessage(e.target.value)}
                            onKeyPress={e => e.key === 'Enter' && handleSendMessage()}
                        />
                        <Button onClick={handleSendMessage}><Send /></Button>
                    </div>
                </footer>
            )}
        </div>
    );
}
