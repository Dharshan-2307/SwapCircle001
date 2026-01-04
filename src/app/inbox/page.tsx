
'use client';

import { useUser, useFirestore, useCollection } from "@/firebase";
import { collection, query, where, orderBy, or } from "firebase/firestore";
import { useMemoFirebase } from "@/firebase/provider";
import { Trade, TradeHistory } from "@/lib/types";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { useRouter } from "next/navigation";
import { useState, useEffect, useMemo } from "react";
import TradeCard from "@/components/trade-card";
import ConversationView from "@/components/conversation-view";
import { useToast } from "@/hooks/use-toast";
import { FirestorePermissionError } from "@/firebase/errors";
import { errorEmitter } from "@/firebase/error-emitter";
import { updateDocumentNonBlocking, setDocumentNonBlocking } from "@/firebase/non-blocking-updates";
import { cn } from "@/lib/utils";
import { doc, writeBatch, serverTimestamp, getDoc } from 'firebase/firestore';


export default function InboxPage() {
    const { user, isUserLoading } = useUser();
    const firestore = useFirestore();
    const router = useRouter();
    const [selectedTradeId, setSelectedTradeId] = useState<string | null>(null);
    const { toast } = useToast();

    useEffect(() => {
        if (!isUserLoading && !user) {
            router.push('/login?redirect=/inbox');
        }
    }, [isUserLoading, user, router]);

    const activeTradesQuery = useMemoFirebase(() => {
        if (!user || !firestore) return null;
        return query(
            collection(firestore, 'trades'),
            where('participants', 'array-contains', user.uid),
            orderBy('updatedAt', 'desc')
        );
    }, [firestore, user]);
    
    const tradeHistoryQuery = useMemoFirebase(() => {
        if (!user || !firestore) return null;
        return query(
            collection(firestore, 'users', user.uid, 'tradeHistory'),
            orderBy('movedAt', 'desc')
        );
    }, [firestore, user]);


    const { data: trades, isLoading: tradesLoading } = useCollection<Trade>(activeTradesQuery);
    const { data: tradeHistory, isLoading: historyLoading } = useCollection<TradeHistory>(tradeHistoryQuery);
    
    const allTradesLoading = tradesLoading || historyLoading;
    
    const selectedTrade = useMemo(() => {
        if (!selectedTradeId) return null;
        // The selected trade could be active or in history, so we need to check both.
        // History items might not have the full 'Trade' type, so we search active first.
        const active = trades?.find(t => t.id === selectedTradeId);
        if (active) return active;
        const historical = tradeHistory?.find(t => t.id === selectedTradeId);
        if (historical) return historical as unknown as Trade; // Cast for compatibility
        return null;
    }, [selectedTradeId, trades, tradeHistory]);


    useEffect(() => {
        // If a trade is selected but it disappears from the list (e.g. gets rejected/completed),
        // reset the selection to avoid showing a stale conversation.
        if (selectedTradeId && trades && !trades.find(t => t.id === selectedTradeId)) {
             // check history as well
             if (!tradeHistory?.find(t => t.id === selectedTradeId)) {
                setSelectedTradeId(null);
             }
        }
    }, [trades, selectedTradeId, tradeHistory]);

    const handleAccept = (trade: Trade) => {
        if (!firestore) return;

        const batch = writeBatch(firestore);
        const tradeRef = doc(firestore, 'trades', trade.id);
        
        let updateData: any;

        if (trade.tradeType === 'temporary') {
            const proposerItemRef = doc(firestore, 'items', trade.proposerItemId);
            const receiverItemRef = doc(firestore, 'items', trade.receiverItemId);
            
            updateData = { status: 'on-loan', updatedAt: serverTimestamp() };
            batch.update(tradeRef, updateData);
            batch.update(proposerItemRef, { status: 'on-loan' });
            batch.update(receiverItemRef, { status: 'on-loan' });
            
            toast({ title: "Swap Period Started! 🚀", description: "The temporary swap is now active." });
        } else {
            updateData = { status: 'accepted', updatedAt: serverTimestamp() };
            batch.update(tradeRef, updateData);
            toast({ title: "Trade Accepted!", description: "You can now chat with the other user to arrange the swap." });
        }

        batch.commit().catch(error => {
            const contextualError = new FirestorePermissionError({
                operation: 'update',
                path: tradeRef.path,
                requestResourceData: updateData,
            });
            errorEmitter.emit('permission-error', contextualError);
        });
    };

    const handleReject = async (trade: Trade) => {
        if (!firestore) return;
        const batch = writeBatch(firestore);
        const tradeRef = doc(firestore, 'trades', trade.id);

        const historyData = {
            ...trade,
            id: trade.id,
            tradeId: trade.id,
            status: 'rejected',
            movedAt: serverTimestamp(),
        };

        // Add to both users' history subcollections
        const proposerHistoryRef = doc(firestore, 'users', trade.proposerId, 'tradeHistory', trade.id);
        const receiverHistoryRef = doc(firestore, 'users', trade.receiverId, 'tradeHistory', trade.id);
        batch.set(proposerHistoryRef, historyData);
        batch.set(receiverHistoryRef, historyData);

        // Delete from active trades
        batch.delete(tradeRef);
        await batch.commit();

        toast({ title: "Trade rejected ❌" });
        setSelectedTradeId(null);
    };

    const handleCloseConversation = () => {
        setSelectedTradeId(null);
    };
    
    if (isUserLoading || !user) {
        return <InboxSkeleton />;
    }

    const incomingTrades = trades?.filter(t => t.receiverId === user.uid && t.status === 'pending');
    const sentTrades = trades?.filter(t => t.proposerId === user.uid && t.status === 'pending');
    const activeTrades = trades?.filter(t => t.status === 'accepted' || t.status === 'on-loan' || t.status === 'return-pending');


    return (
        <div className="h-[calc(100vh-5rem)] flex md:grid md:grid-cols-3">
            {/* Sidebar for trades list - hidden on mobile when a convo is active */}
            <aside className={cn(
                "w-full md:w-auto md:col-span-1 md:flex flex-col border-r overflow-y-auto transition-transform duration-300 ease-in-out",
                selectedTradeId ? "hidden md:flex" : "flex"
            )}>
                <div className="p-4">
                    <h1 className="text-2xl font-bold">Inbox</h1>
                </div>
                <Tabs defaultValue="incoming" className="w-full">
                    <TabsList className="grid w-full grid-cols-4">
                        <TabsTrigger value="incoming">Incoming</TabsTrigger>
                        <TabsTrigger value="sent">Sent</TabsTrigger>
                        <TabsTrigger value="active">Active</TabsTrigger>
                        <TabsTrigger value="history">History</TabsTrigger>
                    </TabsList>
                    <TabsContent value="incoming">
                        {allTradesLoading ? <TradeListSkeleton /> : (
                            incomingTrades?.length ? incomingTrades.map(trade => (
                                <TradeCard key={trade.id} trade={trade} currentUserId={user.uid} onSelect={() => setSelectedTradeId(trade.id)} isSelected={selectedTrade?.id === trade.id} />
                            )) : <p className="p-4 text-muted-foreground">No incoming requests.</p>
                        )}
                    </TabsContent>
                    <TabsContent value="sent">
                        {allTradesLoading ? <TradeListSkeleton /> : (
                           sentTrades?.length ? sentTrades.map(trade => (
                                <TradeCard key={trade.id} trade={trade} currentUserId={user.uid} onSelect={() => setSelectedTradeId(trade.id)} isSelected={selectedTrade?.id === trade.id} />
                            )) : <p className="p-4 text-muted-foreground">No sent requests.</p>
                        )}
                    </TabsContent>
                     <TabsContent value="active">
                         {allTradesLoading ? <TradeListSkeleton /> : (
                           activeTrades?.length ? activeTrades.map(trade => (
                                <TradeCard key={trade.id} trade={trade} currentUserId={user.uid} onSelect={() => setSelectedTradeId(trade.id)} isSelected={selectedTrade?.id === trade.id} />
                            )) : <p className="p-4 text-muted-foreground">No active trades.</p>
                        )}
                    </TabsContent>
                     <TabsContent value="history">
                         {allTradesLoading ? <TradeListSkeleton /> : (
                           tradeHistory?.length ? tradeHistory.map(trade => (
                                <TradeCard key={trade.id} trade={trade as unknown as Trade} currentUserId={user.uid} onSelect={() => setSelectedTradeId(trade.id)} isSelected={selectedTrade?.id === trade.id} />
                            )) : <p className="p-4 text-muted-foreground">No trade history.</p>
                        )}
                    </TabsContent>
                </Tabs>
            </aside>
            
            {/* Conversation view - hidden on mobile unless a convo is active */}
            <main className={cn(
                "md:col-span-2 flex-col",
                selectedTradeId ? "flex" : "hidden md:flex"
            )}>
                {selectedTrade ? (
                    <ConversationView 
                        trade={selectedTrade as Trade} 
                        currentUserId={user.uid} 
                        onAccept={handleAccept}
                        onReject={handleReject}
                        onClose={handleCloseConversation}
                    />
                ) : (
                    <div className="flex-1 items-center justify-center text-muted-foreground hidden md:flex">
                        {allTradesLoading ? <p>Loading...</p> : <p>Select a trade to view the conversation.</p>}
                    </div>
                )}
            </main>
        </div>
    );
}


function InboxSkeleton() {
    return (
        <div className="h-[calc(100vh-5rem)] flex animate-pulse">
            <aside className="w-full md:w-1/3 border-r p-4 space-y-4">
                <Skeleton className="h-8 w-1/2" />
                <div className="grid grid-cols-4 gap-2">
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                </div>
                <TradeListSkeleton />
            </aside>
            <main className="hidden md:flex w-2/3 items-center justify-center">
                 <p className="text-muted-foreground">Loading trades...</p>
            </main>
        </div>
    );
}

function TradeListSkeleton() {
    return (
        <div className="space-y-2 p-2">
            {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="flex items-center gap-4 p-2 rounded-lg">
                    <Skeleton className="h-12 w-12 rounded-md" />
                    <div className="flex-1 space-y-2">
                        <Skeleton className="h-4 w-3/4" />
                        <Skeleton className="h-4 w-1/2" />
                    </div>
                </div>
            ))}
        </div>
    );
}

    