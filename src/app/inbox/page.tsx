
'use client';

import { useUser, useFirestore, useCollection } from "@/firebase";
import { collection, query, where, doc, writeBatch, serverTimestamp, getDoc, updateDoc } from "firebase/firestore";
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
import { updateDocumentNonBlocking } from "@/firebase/non-blocking-updates";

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
    
    const tradeHistoryQueryProposer = useMemoFirebase(() => {
        if (!user) return null;
        return query(
            collection(firestore, "tradeHistory"),
            where("proposerId", "==", user.uid)
        );
    }, [firestore, user]);

    const tradeHistoryQueryReceiver = useMemoFirebase(() => {
        if (!user) return null;
        return query(
            collection(firestore, "tradeHistory"),
            where("receiverId", "==", user.uid)
        );
    }, [firestore, user]);

    const { data: proposedTrades, isLoading: proposedTradesLoading } = useCollection<Trade>(proposedTradesQuery);
    const { data: receivedTrades, isLoading: receivedTradesLoading } = useCollection<Trade>(receivedTradesQuery);
    const { data: historyAsProposer, isLoading: historyLoading1 } = useCollection<TradeHistory>(tradeHistoryQueryProposer);
    const { data: historyAsReceiver, isLoading: historyLoading2 } = useCollection<TradeHistory>(tradeHistoryQueryReceiver);
    
    const tradeHistory = useMemo(() => {
        if (!historyAsProposer || !historyAsReceiver) return [];
        const combined = [...historyAsProposer, ...historyAsReceiver];
        const unique = Array.from(new Map(combined.map(t => [t.id, t])).values());
        return unique.sort((a, b) => b.movedAt.toDate() - a.movedAt.toDate());
    }, [historyAsProposer, historyAsReceiver]);


    const trades = useMemo(() => {
        if (!proposedTrades || !receivedTrades) return null;
        const allTrades = [...proposedTrades, ...receivedTrades];
        // Filter out trades where either item is null or undefined
        const validTrades = allTrades.filter(t => t.proposerItem && t.receiverItem);
        const uniqueTrades = Array.from(new Map(validTrades.map(t => [t.id, t])).values());
        return uniqueTrades.sort((a, b) => (b.updatedAt?.toDate() || b.createdAt.toDate()) - (a.updatedAt?.toDate() || a.createdAt.toDate()));
    }, [proposedTrades, receivedTrades]);
    
    const tradesLoading = proposedTradesLoading || receivedTradesLoading || historyLoading1 || historyLoading2;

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

        try {
            const batch = writeBatch(firestore);
            const tradeRef = doc(firestore, 'trades', trade.id);

            if (trade.tradeType === 'temporary') {
                // Immediately start the loan period
                const proposerItemRef = doc(firestore, 'items', trade.proposerItemId);
                const receiverItemRef = doc(firestore, 'items', trade.receiverItemId);
                
                batch.update(tradeRef, { 
                    status: 'on-loan', 
                    updatedAt: serverTimestamp() // This timestamp marks the start of the loan
                });
                batch.update(proposerItemRef, { status: 'on-loan' });
                batch.update(receiverItemRef, { status: 'on-loan' });
                
                await batch.commit();
                toast({ title: "Swap Period Started! 🚀", description: "The temporary swap is now active." });
                if(selectedTrade?.id === trade.id) {
                     setSelectedTrade(prev => prev ? {...prev, status: 'on-loan', updatedAt: new Date()} : null);
                }

            } else {
                // Permanent trade - just accept
                batch.update(tradeRef, { status: 'accepted', updatedAt: serverTimestamp() });
                await batch.commit();
                toast({ title: "Trade Accepted!", description: "You can now chat with the other user to arrange the swap." });
                 if(selectedTrade?.id === trade.id) {
                    setSelectedTrade(prev => prev ? {...prev, status: 'accepted'} : null);
                }
            }
        } catch (error) {
             toast({ variant: "destructive", title: "Error", description: "Could not update the trade." });
             console.error("Error accepting trade: ", error);
        }
    };

    const handleReject = async (trade: Trade) => {
        if (!firestore) return;
        const tradeRef = doc(firestore, 'trades', trade.id);
        const updateData = { status: 'rejected', updatedAt: serverTimestamp() };
        
        updateDocumentNonBlocking(tradeRef, updateData);

        toast({ title: "Trade rejected ❌" });
        if(selectedTrade?.id === trade.id) {
            setSelectedTrade(prev => prev ? {...prev, status: 'rejected'} : null);
        }
    };

    const handleCloseConversation = () => {
        setSelectedTrade(null);
    };
    
    if (isUserLoading || !user) {
        return <InboxSkeleton />;
    }

    const incomingTrades = trades?.filter(t => t.receiverId === user.uid && t.status === 'pending');
    const sentTrades = trades?.filter(t => t.proposerId === user.uid && t.status === 'pending');
    const activeTrades = trades?.filter(t => t.status === 'accepted' || t.status === 'on-loan' || t.status === 'return-pending');
    const historicTrades = trades?.filter(t => t.status === 'completed' || t.status === 'rejected');


    return (
        <div className="h-[calc(100vh-4rem)] flex">
            <aside className="w-1/3 border-r overflow-y-auto">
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
                     <TabsContent value="history">
                         {tradesLoading ? <TradeListSkeleton /> : (
                           historicTrades?.length ? historicTrades.map(trade => (
                                <TradeCard key={trade.id} trade={trade} currentUserId={user.uid} onSelect={() => setSelectedTrade(trade)} isSelected={selectedTrade?.id === trade.id} />
                            )) : <p className="p-4 text-muted-foreground">No trade history.</p>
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
                        onClose={handleCloseConversation}
                    />
                ) : (
                    <div className="flex-1 flex items-center justify-center text-muted-foreground">
                        {tradesLoading ? <p>Loading...</p> : <p>Select a trade to view the conversation.</p>}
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
                <div className="grid grid-cols-4 gap-2">
                    <Skeleton className="h-10 w-full" />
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
