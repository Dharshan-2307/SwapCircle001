
'use client';

import { useUser, useFirestore, useCollection } from "@/firebase";
import { collection, query, where, orderBy } from "firebase/firestore";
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
import { cn } from "@/lib/utils";
import { doc, writeBatch, serverTimestamp, getDoc, updateDoc } from 'firebase/firestore';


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

    // Single, secure query for active trades. This is the ONLY query to the `trades` collection.
    const tradesQuery = useMemoFirebase(() => {
        if (!user || !firestore) return null; // Critical guard: Do not query if user or firestore is not ready.
        return query(
            collection(firestore, 'trades'),
            where('participants', 'array-contains', user.uid),
            orderBy('updatedAt', 'desc')
        );
    }, [firestore, user]);
    
    // Single, secure query for trade history. This is the ONLY query to the user's `tradeHistory` subcollection.
    const tradeHistoryQuery = useMemoFirebase(() => {
        if (!user || !firestore) return null; // Critical guard
        return query(
            collection(firestore, 'users', user.uid, 'tradeHistory'),
            orderBy('movedAt', 'desc')
        );
    }, [firestore, user]);


    const { data: activeTradesData, isLoading: tradesLoading } = useCollection<Trade>(tradesQuery);
    const { data: tradeHistory, isLoading: historyLoading } = useCollection<TradeHistory>(tradeHistoryQuery);
    
    const allTradesLoading = tradesLoading || historyLoading;
    
    // Client-side filtering for tabs. This is safe because it operates on data already fetched securely.
    const invitations = useMemo(() => activeTradesData?.filter(t => t.receiverId === user?.uid && t.status === 'invited') || [], [activeTradesData, user]);
    const sentTrades = useMemo(() => activeTradesData?.filter(t => t.proposerId === user?.uid && (t.status === 'invited' || t.status === 'pending-confirmation')) || [], [activeTradesData, user]);
    const activeTrades = useMemo(() => activeTradesData?.filter(t => ['active', 'on-loan', 'return-pending'].includes(t.status) || (t.status === 'pending-confirmation' && t.receiverId === user?.uid)) || [], [activeTradesData, user]);


    const selectedTrade = useMemo(() => {
        if (!selectedTradeId) return null;
        const active = activeTradesData?.find(t => t.id === selectedTradeId);
        if (active) return active;
        const historical = tradeHistory?.find(t => t.id === selectedTradeId);
        if (historical) return historical as unknown as Trade; 
        return null;
    }, [selectedTradeId, activeTradesData, tradeHistory]);


    useEffect(() => {
        // If a trade is selected but it disappears from the list, reset the selection.
        if (selectedTradeId && !activeTradesData?.find(t => t.id === selectedTradeId) && !tradeHistory?.find(t => t.id === selectedTradeId)) {
            setSelectedTradeId(null);
        }
    }, [activeTradesData, selectedTradeId, tradeHistory]);

    const handleAccept = async (trade: Trade) => {
        if (!firestore || !user) return;
        
        const tradeRef = doc(firestore, 'trades', trade.id);
        const isReceiver = trade.receiverId === user.uid;
        let newStatus: Trade['status'] = 'pending-confirmation';
        
        const updateData: any = {
            [`${isReceiver ? 'receiverAccepted' : 'proposerAccepted'}`]: true,
            updatedAt: serverTimestamp(),
        };

        const otherUserAccepted = isReceiver ? trade.proposerAccepted : trade.receiverAccepted;

        if (otherUserAccepted) {
            newStatus = trade.tradeType === 'temporary' ? 'on-loan' : 'active';
            updateData.status = newStatus;
        } else {
            updateData.status = 'pending-confirmation';
        }

        try {
            await updateDoc(tradeRef, updateData);
            if (newStatus === 'active' || newStatus === 'on-loan') {
                toast({ title: "Trade Activated!", description: "You can now chat with the other user." });
                // If temporary, also update item statuses
                if (newStatus === 'on-loan') {
                    const batch = writeBatch(firestore);
                    const proposerItemRef = doc(firestore, 'items', trade.proposerItemId);
                    const receiverItemRef = doc(firestore, 'items', trade.receiverItemId);
                    batch.update(proposerItemRef, { status: 'on-loan' });
                    batch.update(receiverItemRef, { status: 'on-loan' });
                    await batch.commit();
                }
            } else {
                toast({ title: "Accepted!", description: "Waiting for the other user to accept." });
            }
        } catch (error: any) {
            const contextualError = new FirestorePermissionError({
                operation: 'update',
                path: tradeRef.path,
                requestResourceData: updateData,
            });
            errorEmitter.emit('permission-error', contextualError);
        }
    };


    const handleReject = async (trade: Trade) => {
        if (!firestore) return;
        const batch = writeBatch(firestore);
        const tradeRef = doc(firestore, 'trades', trade.id);

        const historyData: Omit<TradeHistory, 'id'> & { id: string } = {
            ...trade,
            id: trade.id,
            tradeId: trade.id,
            status: 'rejected',
            movedAt: serverTimestamp(),
            participants: trade.participants,
        };

        const proposerHistoryRef = doc(firestore, 'users', trade.proposerId, 'tradeHistory', trade.id);
        const receiverHistoryRef = doc(firestore, 'users', trade.receiverId, 'tradeHistory', trade.id);
        batch.set(proposerHistoryRef, historyData);
        batch.set(receiverHistoryRef, historyData);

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

    return (
        <div className="h-[calc(100vh-5rem)] flex md:grid md:grid-cols-3">
            <aside className={cn(
                "w-full md:w-auto md:col-span-1 md:flex flex-col border-r overflow-y-auto transition-transform duration-300 ease-in-out",
                selectedTradeId ? "hidden md:flex" : "flex"
            )}>
                <div className="p-4">
                    <h1 className="text-2xl font-bold">Inbox</h1>
                </div>
                <Tabs defaultValue="invitations" className="w-full">
                    <TabsList className="grid w-full grid-cols-4">
                        <TabsTrigger value="invitations">Invitations</TabsTrigger>
                        <TabsTrigger value="active">Active</TabsTrigger>
                        <TabsTrigger value="sent">Sent</TabsTrigger>
                        <TabsTrigger value="history">History</TabsTrigger>
                    </TabsList>
                    <TabsContent value="invitations">
                        {allTradesLoading ? <TradeListSkeleton /> : (
                            invitations.length > 0 ? invitations.map(trade => (
                                <TradeCard key={trade.id} trade={trade} currentUserId={user.uid} onSelect={() => setSelectedTradeId(trade.id)} isSelected={selectedTrade?.id === trade.id} />
                            )) : <p className="p-4 text-muted-foreground">No new invitations.</p>
                        )}
                    </TabsContent>
                    <TabsContent value="active">
                         {allTradesLoading ? <TradeListSkeleton /> : (
                           activeTrades.length > 0 ? activeTrades.map(trade => (
                                <TradeCard key={trade.id} trade={trade} currentUserId={user.uid} onSelect={() => setSelectedTradeId(trade.id)} isSelected={selectedTrade?.id === trade.id} />
                            )) : <p className="p-4 text-muted-foreground">No active trades.</p>
                        )}
                    </TabsContent>
                    <TabsContent value="sent">
                        {allTradesLoading ? <TradeListSkeleton /> : (
                           sentTrades.length > 0 ? sentTrades.map(trade => (
                                <TradeCard key={trade.id} trade={trade} currentUserId={user.uid} onSelect={() => setSelectedTradeId(trade.id)} isSelected={selectedTrade?.id === trade.id} />
                            )) : <p className="p-4 text-muted-foreground">No sent requests.</p>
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
    

    