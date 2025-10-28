'use client';

import { useUser, useFirestore, useCollection } from "@/firebase";
import { collection, query, where, doc, writeBatch, serverTimestamp, getDoc } from "firebase/firestore";
import { useMemoFirebase } from "@/firebase/provider";
import { Trade } from "@/lib/types";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { useRouter } from "next/navigation";
import { useState, useEffect, useMemo } from "react";
import TradeCard from "@/components/trade-card";
import ConversationView from "@/components/conversation-view";
import { useToast } from "@/hooks/use-toast";
import { FirestorePermissionError } from "@/firebase/errors";
import { errorEmitter } from "@/firebase/error-emitter";

export default function InboxPage() {
    const { user, isUserLoading } = useUser();
    const firestore = useFirestore();
    const router = useRouter();
    const [selectedTrade, setSelectedTrade] = useState<Trade | null>(null);
    const { toast } = useToast();

    useEffect(() => {
        if (!isUserLoading && !user) {
            router.push('/login?redirect=/inbox');
        }
    }, [isUserLoading, user, router]);

    const proposedTradesQuery = useMemoFirebase(() => {
        if (!user) return null;
        return query(
            collection(firestore, 'trades'),
            where('proposerId', '==', user.uid)
        );
    }, [firestore, user]);

    const receivedTradesQuery = useMemoFirebase(() => {
        if (!user) return null;
        return query(
            collection(firestore, 'trades'),
            where('receiverId', '==', user.uid)
        );
    }, [firestore, user]);

    const { data: proposedTrades, isLoading: proposedTradesLoading } = useCollection<Trade>(proposedTradesQuery);
    const { data: receivedTrades, isLoading: receivedTradesLoading } = useCollection<Trade>(receivedTradesQuery);

    const trades = useMemo(() => {
        if (!proposedTrades || !receivedTrades) return null;
        const allTrades = [...proposedTrades, ...receivedTrades];
        const uniqueTrades = Array.from(new Map(allTrades.map(t => [t.id, t])).values());
        return uniqueTrades.sort((a, b) => b.createdAt.toDate() - a.createdAt.toDate());
    }, [proposedTrades, receivedTrades]);
    
    const tradesLoading = proposedTradesLoading || receivedTradesLoading;

    useEffect(() => {
        if (trades && trades.length > 0 && !selectedTrade) {
            setSelectedTrade(trades[0]);
        }
        if (selectedTrade && trades && !trades.find(t => t.id === selectedTrade.id)) {
            setSelectedTrade(trades.length > 0 ? trades[0] : null);
        }
    }, [trades, selectedTrade]);

    const handleAccept = async (trade: Trade) => {
        if (!firestore) return;
        const batch = writeBatch(firestore);
        const tradeRef = doc(firestore, 'trades', trade.id);
        const historyTradeRef = doc(firestore, 'tradeHistory', trade.id);

        try {
            const tradeSnap = await getDoc(tradeRef);
            if (!tradeSnap.exists()) {
                toast({ variant: "destructive", title: "Error", description: "This trade no longer exists." });
                return;
            }
            const tradeData = tradeSnap.data();

            const historyData = {
                ...tradeData,
                status: 'accepted',
                updatedAt: serverTimestamp(),
                movedAt: serverTimestamp()
            };

            batch.set(historyTradeRef, historyData);
            batch.delete(tradeRef);

            await batch.commit();
            toast({ title: "Trade moved to history ✅" });
            setSelectedTrade(null); // Clear selection as it's moved

        } catch (error) {
            const permissionError = new FirestorePermissionError({
                path: tradeRef.path,
                operation: 'delete',
                requestResourceData: {},
            });
            errorEmitter.emit('permission-error', permissionError);
        }
    };

    const handleReject = async (trade: Trade) => {
        if (!firestore) return;
        const batch = writeBatch(firestore);
        const tradeRef = doc(firestore, 'trades', trade.id);
        const updateData = { status: 'rejected', updatedAt: serverTimestamp() };
        
        batch.update(tradeRef, updateData);

        batch.commit().then(() => {
            toast({ title: "Trade rejected ❌" });
            if(selectedTrade?.id === trade.id) {
                setSelectedTrade(prev => prev ? {...prev, status: 'rejected'} : null);
            }
        }).catch(error => {
            const permissionError = new FirestorePermissionError({
                path: tradeRef.path,
                operation: 'update',
                requestResourceData: updateData,
            });
            errorEmitter.emit('permission-error', permissionError);
        });
    };
    
    if (isUserLoading || !user) {
        return <InboxSkeleton />;
    }

    const incomingTrades = trades?.filter(t => t.receiverId === user.uid && t.status === 'pending');
    const sentTrades = trades?.filter(t => t.proposerId === user.uid && t.status === 'pending');
    const activeTrades = trades?.filter(t => t.status === 'accepted' || t.status === 'completed' || t.status === 'rejected');

    return (
        <div className="h-[calc(100vh-4rem)] flex">
            <aside className="w-1/3 border-r overflow-y-auto">
                <div className="p-4">
                    <h1 className="text-2xl font-bold">Inbox</h1>
                </div>
                <Tabs defaultValue="incoming" className="w-full">
                    <TabsList className="grid w-full grid-cols-3">
                        <TabsTrigger value="incoming">Incoming</TabsTrigger>
                        <TabsTrigger value="sent">Sent</TabsTrigger>
                        <TabsTrigger value="active">Active</TabsTrigger>
                    </TabsList>
                    <TabsContent value="incoming">
                        {tradesLoading ? <TradeListSkeleton /> : (
                            incomingTrades?.length ? incomingTrades.map(trade => (
                                <TradeCard key={trade.id} trade={trade} currentUserId={user.uid} onSelect={() => setSelectedTrade(trade)} isSelected={selectedTrade?.id === trade.id} />
                            )) : <p className="p-4 text-muted-foreground">No incoming requests.</p>
                        )}
                    </TabsContent>
                    <TabsContent value="sent">
                        {tradesLoading ? <TradeListSkeleton /> : (
                           sentTrades?.length ? sentTrades.map(trade => (
                                <TradeCard key={trade.id} trade={trade} currentUserId={user.uid} onSelect={() => setSelectedTrade(trade)} isSelected={selectedTrade?.id === trade.id} />
                            )) : <p className="p-4 text-muted-foreground">No sent requests.</p>
                        )}
                    </TabsContent>
                    <TabsContent value="active">
                         {tradesLoading ? <TradeListSkeleton /> : (
                           activeTrades?.length ? activeTrades.map(trade => (
                                <TradeCard key={trade.id} trade={trade} currentUserId={user.uid} onSelect={() => setSelectedTrade(trade)} isSelected={selectedTrade?.id === trade.id} />
                            )) : <p className="p-4 text-muted-foreground">No active trades.</p>
                        )}
                    </TabsContent>
                </Tabs>
            </aside>
            <main className="w-2/3 flex flex-col">
                {selectedTrade ? (
                    <ConversationView 
                        trade={selectedTrade} 
                        currentUserId={user.uid} 
                        onAccept={handleAccept}
                        onReject={handleReject}
                    />
                ) : (
                    <div className="flex-1 flex items-center justify-center text-muted-foreground">
                        <p>Select a trade to view the conversation.</p>
                    </div>
                )}
            </main>
        </div>
    );
}


function InboxSkeleton() {
    return (
        <div className="h-[calc(100vh-4rem)] flex animate-pulse">
            <aside className="w-1/3 border-r p-4 space-y-4">
                <Skeleton className="h-8 w-1/2" />
                <div className="grid grid-cols-3 gap-2">
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                </div>
                <TradeListSkeleton />
            </aside>
            <main className="w-2/3 flex items-center justify-center">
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
