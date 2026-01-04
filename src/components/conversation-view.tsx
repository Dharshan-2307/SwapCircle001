
'use client';

import { Trade, Message, UserProfile } from "@/lib/types";
import Image from "next/image";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Send, ArrowRightLeft, CheckCircle, Star, MessageSquareOff, CalendarDays, Undo2, Hourglass, Timer, X, MoreVertical, ShieldAlert, UserX, Ban, ArrowLeft } from "lucide-react";
import { useFirestore, useCollection, useDoc } from "@/firebase";
import { collection, query, orderBy, serverTimestamp, doc, writeBatch, getDoc, arrayUnion } from "firebase/firestore";
import { useMemoFirebase } from "@/firebase/provider";
import { useState, useEffect, useMemo } from "react";
import { ScrollArea } from "./ui/scroll-area";
import { cn } from "@/lib/utils";
import { addDocumentNonBlocking, updateDocumentNonBlocking } from "@/firebase/non-blocking-updates";
import { useToast } from "@/hooks/use-toast";
import ReviewDialog from "./review-dialog";
import { Badge } from "./ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "./ui/dropdown-menu";
import ReportDialog from "./report-dialog";
import BlockDialog from "./block-dialog";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";

type ConversationViewProps = {
    trade: Trade;
    currentUserId: string;
    onAccept: (trade: Trade) => void;
    onReject: (trade: Trade) => void;
    onClose: () => void;
};

function SwapTimer({ startDate, durationDays }: { startDate: Date, durationDays: number }) {
    const [timeLeft, setTimeLeft] = useState("");

    useEffect(() => {
        const calculateTimeLeft = () => {
            const now = new Date();
            const endTime = new Date(startDate.getTime() + durationDays * 24 * 60 * 60 * 1000);
            const difference = endTime.getTime() - now.getTime();

            if (difference <= 0) {
                setTimeLeft("Time's up! Please arrange to return the items.");
                return;
            }

            const days = Math.floor(difference / (1000 * 60 * 60 * 24));
            const hours = Math.floor((difference / (1000 * 60 * 60)) % 24);

            let timeString = "";
            if (days > 0) {
                timeString += `${days} ${days > 1 ? 'days' : 'day'} `;
            }
            if (hours > 0 || days === 0) {
                timeString += `${hours} ${hours > 1 ? 'hours' : 'hour'} `;
            }
            
            if (timeString === "") {
                 const minutes = Math.floor((difference / 1000 / 60) % 60);
                 if(minutes > 0) {
                    timeString = `${minutes} ${minutes > 1 ? 'minutes' : 'minute'} remaining`;
                 } else {
                    const seconds = Math.floor((difference / 1000) % 60);
                    timeString = `${seconds} ${seconds > 1 ? 'seconds' : 'second'} remaining`;
                 }
            } else {
                timeString += "remaining";
            }


            setTimeLeft(timeString);
        };

        calculateTimeLeft();
        const interval = setInterval(calculateTimeLeft, 1000);

        return () => clearInterval(interval);
    }, [startDate, durationDays]);

    return (
        <div className="flex items-center gap-3 rounded-lg border bg-card p-4 text-sm font-medium text-amber-600 dark:text-amber-500">
             <Timer className="h-5 w-5 flex-shrink-0" />
            <p><span className="font-bold text-card-foreground">Trading is active</span> | {timeLeft}</p>
        </div>
    );
}


export default function ConversationView({ trade, currentUserId, onAccept, onReject, onClose }: ConversationViewProps) {
    const firestore = useFirestore();
    const [newMessage, setNewMessage] = useState("");
    const [isReviewDialogOpen, setReviewDialogOpen] = useState(false);
    const [isReportDialogOpen, setReportDialogOpen] = useState(false);
    const [isBlockDialogOpen, setBlockDialogOpen] = useState(false);

    const { toast } = useToast();

    const messagesQuery = useMemoFirebase(() => {
        return query(
            collection(firestore, 'trades', trade.id, 'messages'),
            orderBy('createdAt', 'asc')
        );
    }, [firestore, trade.id]);

    const { data: messages } = useCollection<Message>(messagesQuery);
    const messagesCollection = useMemoFirebase(() => collection(firestore, 'trades', trade.id, 'messages'), [firestore, trade.id]);
    
    const isProposer = currentUserId === trade.proposerId;
    const otherUser = isProposer ? { id: trade.receiverId, username: trade.receiverUsername } : { id: trade.proposerId, username: trade.proposerUsername };
    
    const currentUserProfileRef = useMemoFirebase(() => doc(firestore, 'users', currentUserId), [firestore, currentUserId]);
    const otherUserProfileRef = useMemoFirebase(() => doc(firestore, 'users', otherUser.id), [firestore, otherUser.id]);
    
    const { data: currentUserProfile } = useDoc<UserProfile>(currentUserProfileRef);
    const { data: otherUserProfile } = useDoc<UserProfile>(otherUserProfileRef);

    const amIBlocked = useMemo(() => otherUserProfile?.blockedUsers?.includes(currentUserId), [otherUserProfile, currentUserId]);
    const haveIBlocked = useMemo(() => currentUserProfile?.blockedUsers?.includes(otherUser.id), [currentUserProfile, otherUser.id]);


    const handleSendMessage = () => {
        if (!newMessage.trim() || !messagesCollection) return;
        
        addDocumentNonBlocking(messagesCollection, {
            tradeId: trade.id,
            senderId: currentUserId,
            text: newMessage.trim(),
            createdAt: serverTimestamp(),
        });

        setNewMessage("");
    };

    const userRoleField = isProposer ? 'proposer' : 'receiver';
    const otherUserRoleField = isProposer ? 'receiver' : 'proposer';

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
             // This is the second user. Set status to 'completed' first for UI feedback.
            updateDocumentNonBlocking(tradeRef, { status: 'completed', updatedAt: serverTimestamp(), [`${userRoleField}AgreedStart`]: true });
            toast({ title: "Trade Completed! ✅", description: "This trade will be moved to your history." });
            
            // Open review dialog immediately
            setReviewDialogOpen(true);

            // Then, after a short delay for the UI to update, archive the trade.
            setTimeout(async () => {
                const batch = writeBatch(firestore);
                const updatedTradeDoc = await getDoc(tradeRef); // Re-fetch the latest data
                if (!updatedTradeDoc.exists()) return;
                
                const historyData = {
                    ...updatedTradeDoc.data(),
                    id: updatedTradeDoc.id,
                    tradeId: updatedTradeDoc.id,
                    status: 'completed',
                    movedAt: serverTimestamp(),
                };

                // Add to both users' history subcollections
                const proposerHistoryRef = doc(firestore, 'users', trade.proposerId, 'tradeHistory', trade.id);
                const receiverHistoryRef = doc(firestore, 'users', trade.receiverId, 'tradeHistory', trade.id);
                batch.set(proposerHistoryRef, historyData);
                batch.set(receiverHistoryRef, historyData);
                
                // Update item statuses
                const proposerItemRef = doc(firestore, 'items', trade.proposerItemId);
                batch.update(proposerItemRef, { status: 'traded' });
                const receiverItemRef = doc(firestore, 'items', trade.receiverItemId);
                batch.update(receiverItemRef, { status: 'traded' });
                
                // Update swap history for both users
                const proposerProfileRef = doc(firestore, 'users', trade.proposerId);
                const receiverProfileRef = doc(firestore, 'users', trade.receiverId);
                batch.update(proposerProfileRef, { swapHistory: arrayUnion(trade.id) });
                batch.update(receiverProfileRef, { swapHistory: arrayUnion(trade.id) });

                // Delete original trade
                batch.delete(tradeRef);
                
                try {
                    await batch.commit();
                } catch (error: any) {
                    console.error("Error archiving trade: ", error);
                }
            }, 2000); // 2-second delay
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
            setReviewDialogOpen(true); // Ask for review on temporary trades too
            const batch = writeBatch(firestore);
            
            const historyData = {
                ...currentTradeData,
                id: currentTradeData.id,
                tradeId: currentTradeData.id,
                status: 'completed',
                movedAt: serverTimestamp(),
            };

            // Add to both users' history subcollections
            const proposerHistoryRef = doc(firestore, 'users', trade.proposerId, 'tradeHistory', trade.id);
            const receiverHistoryRef = doc(firestore, 'users', trade.receiverId, 'tradeHistory', trade.id);
            batch.set(proposerHistoryRef, historyData);
            batch.set(receiverHistoryRef, historyData);

            // Update item statuses to available
            const proposerItemRef = doc(firestore, 'items', trade.proposerItemId);
            batch.update(proposerItemRef, { status: 'available' });
            const receiverItemRef = doc(firestore, 'items', trade.receiverItemId);
            batch.update(receiverItemRef, { status: 'available' });

            // Update swap history for both users
            const proposerProfileRef = doc(firestore, 'users', trade.proposerId);
            const receiverProfileRef = doc(firestore, 'users', trade.receiverId);
            batch.update(proposerProfileRef, { swapHistory: arrayUnion(trade.id) });
            batch.update(receiverProfileRef, { swapHistory: arrayUnion(trade.id) });

            // Delete original trade doc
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
    const hasUserReviewed = (isProposer && trade.reviewedByProposer) || (isReceiver && trade.reviewedByReceiver);

    const getChatDisabledMessage = () => {
        if (haveIBlocked) return 'You have blocked this user. Messaging is disabled.';
        if (amIBlocked) return 'You have been blocked by this user.';
        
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

    const isChatEnabled = (trade.status === 'accepted' || trade.status === 'on-loan' || trade.status === 'return-pending') && !amIBlocked && !haveIBlocked;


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
                    <Button 
                        className="w-full mt-4" 
                        variant="secondary" 
                        onClick={() => setReviewDialogOpen(true)}
                        disabled={hasUserReviewed}
                    >
                        <Star className="mr-2 h-4 w-4"/>
                        {hasUserReviewed ? 'Review Submitted' : 'Leave a Review'}
                    </Button>
                );

            case 'rejected':
                return <Button className="w-full mt-4" variant="destructive" disabled>❌ Trade Rejected</Button>;
            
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
                // For temporary trades, 'accepted' is skipped, goes straight to 'on-loan'
                return null;
            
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
            <ReportDialog
                isOpen={isReportDialogOpen}
                onOpenChange={setReportDialogOpen}
                trade={trade}
                reporterId={currentUserId}
                reportedUser={otherUser}
            />
            <BlockDialog
                isOpen={isBlockDialogOpen}
                onOpenChange={setBlockDialogOpen}
                currentUserProfileRef={currentUserProfileRef}
                userToBlock={otherUser}
                isBlocked={haveIBlocked}
            />
            <div className="flex flex-col h-full">
                <header className="p-4 border-b space-y-4 shrink-0">
                     <Card className="relative">
                        <div className="absolute top-2 right-2 flex items-center gap-1">
                            <Button variant="ghost" size="icon" className="h-8 w-8 md:hidden" onClick={onClose}>
                                <ArrowLeft className="h-5 w-5" />
                                <span className="sr-only">Back</span>
                            </Button>
                             <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="icon" className="h-8 w-8">
                                        <MoreVertical className="h-5 w-5" />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                     <DropdownMenuItem onSelect={() => setReportDialogOpen(true)}>
                                        <ShieldAlert className="mr-2 h-4 w-4" />
                                        <span>Report User</span>
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onSelect={() => setBlockDialogOpen(true)} className={cn(haveIBlocked && 'text-destructive')}>
                                        {haveIBlocked ? (
                                            <UserX className="mr-2 h-4 w-4" />
                                        ) : (
                                            <Ban className="mr-2 h-4 w-4" />
                                        )}
                                        <span>{haveIBlocked ? 'Unblock' : 'Block'} User</span>
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                            <Button variant="ghost" size="icon" className="h-8 w-8 hidden md:inline-flex" onClick={onClose}>
                                <X className="h-5 w-5" />
                                <span className="sr-only">Close</span>
                            </Button>
                        </div>
                        <CardHeader className="p-4 pr-20">
                           <div className="flex justify-between items-start">
                                <div>
                                    <CardTitle className="capitalize">{trade.tradeType} Trade with {otherUser.username}</CardTitle>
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
                                    <p className="text-sm text-muted-foreground">Their Item</p>
                                    <p className="font-semibold text-card-foreground">{trade.receiverItem.name}</p>
                                </div>
                            </div>
                            <ArrowRightLeft className="h-6 w-6 text-primary mx-4" />
                            <div className="flex items-center gap-2">
                                <Image src={trade.proposerItem.imageUrl} alt={trade.proposerItem.name} width={50} height={50} className="rounded-md object-cover"/>
                                <div>
                                    <p className="text-sm text-muted-foreground">{isProposer ? "Your Offer" : "Their Offer"}</p>
                                    <p className="font-semibold text-card-foreground">{trade.proposerItem.name}</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {trade.status === 'on-loan' && trade.tradeType === 'temporary' && trade.updatedAt && (
                        <SwapTimer startDate={trade.updatedAt.toDate()} durationDays={trade.durationDays!} />
                    )}

                    <div className="flex gap-2">
                       {renderActionButton()}
                    </div>
                </header>

                <ScrollArea className="flex-1 p-4">
                    <div className="space-y-4">
                        {messages?.map(message => (
                            <div key={message.id} className={cn("flex", message.senderId === currentUserId ? "justify-end" : "justify-start")}>
                                <div className={cn("rounded-lg px-4 py-2 max-w-sm", message.senderId === currentUserId ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>
                                    <p>{message.text}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </ScrollArea>
                
                <footer className="p-4 border-t sticky bottom-0 bg-background/80 backdrop-blur-sm">
                    {isChatEnabled ? (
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
                         <div className={cn("flex items-center justify-center gap-2 text-muted-foreground p-3 rounded-md", haveIBlocked || amIBlocked ? "bg-destructive/20 text-destructive-foreground" : "bg-muted")}>
                            {haveIBlocked || amIBlocked ? <Ban className="h-5 w-5"/> : <MessageSquareOff className="h-5 w-5" />}
                            <p className="text-sm font-medium">{getChatDisabledMessage()}</p>
                        </div>
                    )}
                </footer>
            </div>
        </>
    );
}
