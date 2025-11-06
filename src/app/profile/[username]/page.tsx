
'use client';

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Star, Award, MapPin, CalendarDays, AlertTriangle, GitPullRequest, ArrowRightLeft, Edit, Trash2, Loader2 } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import ItemCard from "@/components/item-card";
import { useUser, useCollection, useFirestore, deleteDocumentNonBlocking, useAuth } from "@/firebase";
import { doc, query, collection, where, orderBy, getDocs, limit, deleteDoc, updateDoc } from "firebase/firestore";
import { useMemoFirebase } from "@/firebase/provider";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { UserProfile, Item, Trade, TradeHistory, Review } from '@/lib/types';
import { useParams, useRouter } from "next/navigation";
import { format } from 'date-fns';
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { toast } from "@/hooks/use-toast";
import { uploadImage } from "@/firebase/storage";
import { updateProfile as updateAuthProfile } from "firebase/auth";
import { updateDocumentNonBlocking } from "@/firebase/non-blocking-updates";


export default function ProfilePage() {
    const params = useParams<{ username: string }>(); // This param can be username or UID
    const firestore = useFirestore();
    const { user: currentUser, isUserLoading: isAuthLoading } = useUser();
    const auth = useAuth();
    const router = useRouter();
    const fileInputRef = useRef<HTMLInputElement>(null);
    
    const [isUploading, setIsUploading] = useState(false);
    const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    
    useEffect(() => {
        const fetchUserProfile = async () => {
            if (!params?.username || !firestore) return;
            
            // If the current user is trying to access a profile that isn't their own, redirect.
            if(currentUser && currentUser.uid !== params.username && !isAuthLoading) {
                 router.push('/items');
                 return;
            }

            setIsLoading(true);
            
            let profile: UserProfile | null = null;

            // Try fetching by UID first, as it's more reliable
            const usersByUID = await getDocs(query(collection(firestore, "users"), where("id", "==", params.username), limit(1)));

            if (!usersByUID.empty) {
                profile = { id: usersByUID.docs[0].id, ...usersByUID.docs[0].data() } as UserProfile;
            } else {
                 // Fallback to querying by username if UID fetch fails
                 const usersByUsername = await getDocs(query(collection(firestore, 'users'), where('username', '==', params.username), limit(1)));
                 if (!usersByUsername.empty) {
                    profile = { id: usersByUsername.docs[0].id, ...usersByUsername.docs[0].data() } as UserProfile;
                 }
            }

            setUserProfile(profile);
            setIsLoading(false);
        };

        if(!isAuthLoading){
            fetchUserProfile();
        }
    }, [params?.username, firestore, currentUser, router, isAuthLoading]);

    const userListingsQuery = useMemoFirebase(() => {
        if (!userProfile) return null;
        return query(
            collection(firestore, "items"),
            where("ownerId", "==", userProfile.id),
            orderBy("createdAt", "desc")
        );
    }, [firestore, userProfile]);

    const { data: userListings, isLoading: listingsLoading } = useCollection<Item>(userListingsQuery);

    const tradeHistoryQueryProposer = useMemoFirebase(() => {
        if (!userProfile) return null;
        return query(
            collection(firestore, "tradeHistory"),
            where("proposerId", "==", userProfile.id),
            orderBy("movedAt", "desc")
        );
    }, [firestore, userProfile]);

    const tradeHistoryQueryReceiver = useMemoFirebase(() => {
        if (!userProfile) return null;
        return query(
            collection(firestore, "tradeHistory"),
            where("receiverId", "==", userProfile.id),
            orderBy("movedAt", "desc")
        );
    }, [firestore, userProfile]);

    const { data: historyAsProposer, isLoading: historyLoading1 } = useCollection<TradeHistory>(tradeHistoryQueryProposer);
    const { data: historyAsReceiver, isLoading: historyLoading2 } = useCollection<TradeHistory>(tradeHistoryQueryReceiver);
    
    const tradeHistory = useMemo(() => {
        if (!historyAsProposer || !historyAsReceiver) return null;
        const combined = [...historyAsProposer, ...historyAsReceiver];
        const unique = Array.from(new Map(combined.map(t => [t.id, t])).values());
        return unique.sort((a, b) => b.movedAt.toDate() - a.movedAt.toDate());
    }, [historyAsProposer, historyAsReceiver]);

    const historyLoading = historyLoading1 || historyLoading2;

    const reviewsQuery = useMemoFirebase(() => {
        if (!userProfile) return null;
        return query(
            collection(firestore, `users/${userProfile.id}/reviews`),
            orderBy("createdAt", "desc")
        );
    }, [firestore, userProfile]);

    const { data: reviews, isLoading: reviewsLoading } = useCollection<Review>(reviewsQuery);


    const tradeRequestsQuery = useMemoFirebase(() => {
        if (!userProfile || !currentUser || userProfile.id !== currentUser.uid) return null;
        return query(
            collection(firestore, "trades"),
            where("receiverId", "==", userProfile.id),
            where("status", "==", "pending")
        );
    }, [firestore, userProfile, currentUser]);
    
    const { data: tradeRequests, isLoading: tradesLoading } = useCollection<Trade>(tradeRequestsQuery);

    const requestsPerItem = useMemo(() => {
        if (!tradeRequests) return {};
        return tradeRequests.reduce((acc, trade) => {
            if (trade.receiverItemId) {
                acc[trade.receiverItemId] = (acc[trade.receiverItemId] || 0) + 1;
            }
            return acc;
        }, {} as Record<string, number>);
    }, [tradeRequests]);

    const handleRemoveItem = (itemId: string) => {
      const itemRef = doc(firestore, 'items', itemId);
      deleteDocumentNonBlocking(itemRef);
      toast({
        title: "Item Removed",
        description: "Your item has been successfully removed.",
      });
    };

    const handleEditProfileClick = () => {
        fileInputRef.current?.click();
    };

    const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file || !currentUser) return;

        setIsUploading(true);
        toast({ title: 'Uploading photo...', description: 'Please wait.' });

        try {
            const { url } = await uploadImage(file);
            
            // Update Firestore
            const userDocRef = doc(firestore, 'users', currentUser.uid);
            await updateDoc(userDocRef, { profilePictureUrl: url });

            // Update Firebase Auth profile
            await updateAuthProfile(currentUser, { photoURL: url });

            // Update local state to reflect change immediately
            setUserProfile(prev => prev ? { ...prev, profilePictureUrl: url } : null);
            
            toast({ title: 'Success!', description: 'Your profile picture has been updated.' });

        } catch (error: any) {
            console.error('Error uploading profile picture:', error);
            toast({
                variant: 'destructive',
                title: 'Upload failed',
                description: error.message || 'Could not upload your profile picture.',
            });
        } finally {
            setIsUploading(false);
            // Reset file input
            if(fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        }
    };


    if (isLoading || isAuthLoading) {
        return <ProfilePageSkeleton />
    }

    if (!userProfile) {
        return (
            <div className="container mx-auto py-12 px-4 md:px-6 text-center">
                 <Alert variant="destructive" className="max-w-md mx-auto">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertTitle>User Not Found</AlertTitle>
                    <AlertDescription>
                        This profile could not be loaded. The user may not exist or the link is incorrect.
                    </AlertDescription>
                </Alert>
            </div>
        )
    }

    const isOwnProfile = currentUser?.uid === userProfile.id;
    
    const joinedDate = userProfile?.createdAt ? format(userProfile.createdAt.toDate(), 'MMMM yyyy') : 'N/A';

    return (
        <div className="container mx-auto py-12 px-4 md:px-6">
            <div className="grid md:grid-cols-3 gap-8">
                {/* Left Sidebar - Profile Info */}
                <div className="md:col-span-1 space-y-6">
                    <Card>
                        <CardContent className="p-6 flex flex-col items-center text-center">
                            <Avatar className="w-24 h-24 mb-4 border-2 border-primary/50">
                                <AvatarImage src={userProfile.profilePictureUrl} />
                                <AvatarFallback>{userProfile.username.charAt(0).toUpperCase()}</AvatarFallback>
                            </Avatar>
                            <h1 className="text-2xl font-bold">{userProfile.username}</h1>
                            <p className="text-muted-foreground">@{userProfile.username}</p>
                            {isOwnProfile && (
                                <>
                                    <Button variant="outline" className="mt-4" onClick={handleEditProfileClick} disabled={isUploading}>
                                        {isUploading ? (
                                            <>
                                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                                Uploading...
                                            </>
                                        ) : (
                                            <>
                                                <Edit className="mr-2 h-4 w-4" /> Edit Profile
                                            </>
                                        )}
                                    </Button>
                                    <input
                                        type="file"
                                        ref={fileInputRef}
                                        onChange={handleFileChange}
                                        className="hidden"
                                        accept="image/png, image/jpeg"
                                        disabled={isUploading}
                                    />
                                </>
                            )}
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="p-6 space-y-4 text-sm">
                            {userProfile.location && <div className="flex items-center gap-2 text-muted-foreground"><MapPin className="w-4 h-4"/><span>{userProfile.location}</span></div>}
                            <div className="flex items-center gap-2 text-muted-foreground"><CalendarDays className="w-4 h-4"/><span>Joined {joinedDate}</span></div>
                            <div className="flex items-center gap-2 text-muted-foreground">
                                <Star className="w-4 h-4"/>
                                <span>
                                    {userProfile.rating?.toFixed(1) || 'N/A'} average rating ({userProfile.reviewCount || 0} reviews)
                                </span>
                            </div>
                            <div className="flex items-center gap-2 text-muted-foreground"><Award className="w-4 h-4"/><span>{userProfile.swapHistory?.length || 0} successful swaps</span></div>
                            {userProfile.bio && <p className="pt-2 text-foreground">{userProfile.bio}</p>}
                        </CardContent>
                    </Card>
                </div>

                {/* Right Content - Tabs */}
                <div className="md:col-span-2">
                    <Tabs defaultValue={isOwnProfile ? "dashboard" : "listings"} className="w-full">
                        <TabsList className={`grid w-full ${isOwnProfile ? 'grid-cols-4' : 'grid-cols-3'}`}>
                            {isOwnProfile && <TabsTrigger value="dashboard">Dashboard</TabsTrigger>}
                            <TabsTrigger value="listings">Listings ({listingsLoading ? '...' : userListings?.length || 0})</TabsTrigger>
                             <TabsTrigger value="history">Trade History ({historyLoading ? '...' : tradeHistory?.length || 0})</TabsTrigger>
                            <TabsTrigger value="reviews">Reviews ({reviewsLoading ? '...' : reviews?.length || 0})</TabsTrigger>
                        </TabsList>

                        {isOwnProfile && (
                            <TabsContent value="dashboard" className="mt-6">
                                <Card>
                                    <CardHeader>
                                        <CardTitle>Your Listed Items</CardTitle>
                                        <CardDescription>Manage your items and view incoming trade requests.</CardDescription>
                                    </CardHeader>
                                    <CardContent className="space-y-4">
                                        {listingsLoading || tradesLoading ? (
                                            <>
                                                <ListedItemSkeleton />
                                                <ListedItemSkeleton />
                                            </>
                                        ) : userListings && userListings.length > 0 ? (
                                            userListings.map(item => (
                                                <Card key={item.id}>
                                                    <CardContent className="flex items-center justify-between p-4">
                                                        <div className="flex items-center gap-4 flex-grow min-w-0">
                                                            <Image src={item.imageUrl} alt={item.name} width={64} height={64} className="rounded-md object-cover" />
                                                            <div className="min-w-0">
                                                                <Link href={`/items/${item.id}`} className="font-semibold hover:underline truncate block">{item.name}</Link>
                                                                <p className="text-sm text-muted-foreground">{item.category} &middot; {item.status}</p>
                                                            </div>
                                                        </div>
                                                        <div className="flex items-center gap-4 shrink-0 ml-4">
                                                             <Link href="/inbox" className="flex items-center gap-2 text-muted-foreground hover:text-primary">
                                                                <GitPullRequest className="h-5 w-5" />
                                                                <span className="font-semibold text-foreground">{requestsPerItem[item.id] || 0}</span>
                                                            </Link>
                                                            <AlertDialog>
                                                              <AlertDialogTrigger asChild>
                                                                <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive hover:bg-destructive/10">
                                                                  <Trash2 className="h-4 w-4" />
                                                                </Button>
                                                              </AlertDialogTrigger>
                                                              <AlertDialogContent>
                                                                <AlertDialogHeader>
                                                                  <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                                                                  <AlertDialogDescription>
                                                                    This action cannot be undone. This will permanently delete your item
                                                                    and remove your data from our servers.
                                                                  </AlertDialogDescription>
                                                                </AlertDialogHeader>
                                                                <AlertDialogFooter>
                                                                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                                  <AlertDialogAction onClick={() => handleRemoveItem(item.id)} className="bg-destructive hover:bg-destructive/90">
                                                                    Delete
                                                                  </AlertDialogAction>
                                                                </AlertDialogFooter>
                                                              </AlertDialogContent>
                                                            </AlertDialog>
                                                        </div>
                                                    </CardContent>
                                                </Card>
                                            ))
                                        ) : (
                                            <div className="text-center py-8">
                                                <p className="text-muted-foreground mb-4">You haven't listed any items yet.</p>
                                                <Button asChild>
                                                    <Link href="/items/new">List Your First Item</Link>
                                                </Button>
                                            </div>
                                        )}
                                    </CardContent>
                                </Card>
                            </TabsContent>
                        )}
                        
                        <TabsContent value="listings" className="mt-6">
                            {listingsLoading ? (
                                <div className="grid sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-6">
                                    <Skeleton className="h-64 w-full" />
                                    <Skeleton className="h-64 w-full" />
                                </div>
                            ) : (
                                <div className="grid sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-6">
                                    {userListings && userListings.map(item => <ItemCard key={item.id} item={item} />)}
                                    {(!userListings || userListings.length === 0) && <p className="text-muted-foreground col-span-full text-center py-8">This user has no active listings.</p>}
                                </div>
                            )}
                        </TabsContent>

                        <TabsContent value="history" className="mt-6 space-y-4">
                             {historyLoading ? (
                                <>
                                    <TradeHistorySkeleton />
                                    <TradeHistorySkeleton />
                                </>
                             ) : tradeHistory && tradeHistory.length > 0 ? (
                                tradeHistory.map(trade => (
                                    <Card key={trade.id}>
                                        <CardContent className="p-4">
                                            <div className="flex justify-between items-center mb-2">
                                                <div className="text-sm text-muted-foreground">
                                                    Trade with <a href="#" onClick={(e) => {e.preventDefault(); alert("You cannot view other users' profiles.")}} className="font-semibold text-primary hover:underline">{trade.proposerId === currentUser?.uid ? trade.receiverUsername : trade.proposerUsername}</a>
                                                </div>
                                                <div className="text-sm text-muted-foreground">{format(trade.movedAt.toDate(), 'PP')}</div>
                                            </div>
                                            <div className="flex items-center justify-between gap-4">
                                                <div className="flex-1 flex items-center gap-3 bg-muted/50 p-3 rounded-md">
                                                    <Image src={trade.proposerItemImageUrl} alt={trade.proposerItemName} width={48} height={48} className="rounded-md object-cover" />
                                                    <div>
                                                        <p className="text-xs text-muted-foreground">You gave</p>
                                                        <p className="font-semibold text-sm">{trade.proposerItemName}</p>
                                                    </div>
                                                </div>
                                                <ArrowRightLeft className="w-5 h-5 text-muted-foreground shrink-0" />
                                                <div className="flex-1 flex items-center gap-3 bg-muted/50 p-3 rounded-md">
                                                     <Image src={trade.receiverItemImageUrl} alt={trade.receiverItemName} width={48} height={48} className="rounded-md object-cover" />
                                                    <div>
                                                        <p className="text-xs text-muted-foreground">You received</p>
                                                        <p className="font-semibold text-sm">{trade.receiverItemName}</p>
                                                    </div>
                                                </div>
                                            </div>
                                        </CardContent>
                                    </Card>
                                ))
                             ) : (
                                <div className="text-center py-8">
                                    <p className="text-muted-foreground">No completed trades yet.</p>

                                </div>
                             )}
                        </TabsContent>

                        <TabsContent value="reviews" className="mt-6 space-y-6">
                            {reviewsLoading ? (
                                Array.from({ length: 2 }).map((_, i) => <ReviewSkeleton key={i} />)
                            ) : reviews && reviews.length > 0 ? (
                                reviews.map((review) => (
                                    <Card key={review.id}>
                                        <CardContent className="p-6">
                                            <div className="flex items-start gap-4">
                                                <Avatar>
                                                    {/* In a real app, you'd fetch the reviewer's avatar */}
                                                    <AvatarFallback>{review.fromUsername.charAt(0)}</AvatarFallback>
                                                </Avatar>
                                                <div className="flex-grow">
                                                    <div className="flex justify-between items-center">
                                                        <p className="font-semibold">{review.fromUsername}</p>
                                                        <div className="flex items-center gap-1">
                                                            {[...Array(review.rating)].map((_,j) => <Star key={j} className="w-4 h-4 text-yellow-500 fill-current" />)}
                                                            {[...Array(5 - review.rating)].map((_,j) => <Star key={j} className="w-4 h-4 text-muted-foreground/30" />)}
                                                        </div>
                                                    </div>
                                                    <p className="text-muted-foreground mt-1">{review.comment}</p>
                                                </div>
                                            </div>
                                        </CardContent>
                                    </Card>
                                ))
                            ) : (
                               <p className="text-muted-foreground col-span-full text-center py-8">This user has no reviews yet.</p>
                            )}
                        </TabsContent>
                    </Tabs>
                </div>
            </div>
        </div>
    );
}

function ReviewSkeleton() {
    return (
        <Card>
            <CardContent className="p-6 flex items-start gap-4">
                <Skeleton className="h-10 w-10 rounded-full" />
                <div className="flex-grow space-y-2">
                    <div className="flex justify-between">
                        <Skeleton className="h-4 w-24" />
                        <Skeleton className="h-4 w-32" />
                    </div>
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-4/5" />
                </div>
            </CardContent>
        </Card>
    );
}

function TradeHistorySkeleton() {
    return (
        <Card>
            <CardContent className="p-4 space-y-3">
                 <div className="flex justify-between items-center">
                    <Skeleton className="h-4 w-40" />
                    <Skeleton className="h-4 w-24" />
                </div>
                <div className="flex items-center justify-between gap-4">
                    <div className="flex-1 flex items-center gap-3">
                        <Skeleton className="h-12 w-12 rounded-md" />
                        <div className="space-y-2">
                             <Skeleton className="h-3 w-16" />
                             <Skeleton className="h-4 w-28" />
                        </div>
                    </div>
                     <Skeleton className="h-5 w-5 rounded-full" />
                     <div className="flex-1 flex items-center gap-3">
                        <Skeleton className="h-12 w-12 rounded-md" />
                        <div className="space-y-2">
                             <Skeleton className="h-3 w-16" />
                             <Skeleton className="h-4 w-28" />
                        </div>
                    </div>
                </div>
            </CardContent>
        </Card>
    )
}

function ListedItemSkeleton() {
    return (
        <Card>
            <CardContent className="flex items-center justify-between p-4">
                <div className="flex items-center gap-4">
                    <Skeleton className="h-16 w-16 rounded-md" />
                    <div className="space-y-2">
                        <Skeleton className="h-4 w-32" />
                        <Skeleton className="h-3 w-20" />
                    </div>
                </div>
                <div className="flex items-center gap-4">
                    <Skeleton className="h-5 w-24" />
                    <Skeleton className="h-8 w-20" />
                </div>
            </CardContent>
        </Card>
    );
}

function ProfilePageSkeleton() {
    return (
        <div className="container mx-auto py-12 px-4 md:px-6">
            <div className="grid md:grid-cols-3 gap-8 animate-pulse">
                <div className="md:col-span-1 space-y-6">
                    <Card>
                        <CardContent className="p-6 flex flex-col items-center text-center">
                            <Skeleton className="w-24 h-24 rounded-full mb-4" />
                            <Skeleton className="h-8 w-40 mb-2" />
                            <Skeleton className="h-4 w-32" />
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="p-6 space-y-4">
                            <Skeleton className="h-4 w-full" />
                            <Skeleton className="h-4 w-full" />
                            <Skeleton className="h-4 w-3/4" />
                            <Skeleton className="h-12 w-full mt-2" />
                        </CardContent>
                    </Card>
                </div>
                <div className="md:col-span-2">
                    <Skeleton className="h-10 w-full" />
                    <div className="mt-6 grid sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-6">
                        <Skeleton className="h-64 w-full" />
                        <Skeleton className="h-64 w-full" />
                    </div>
                </div>
            </div>
        </div>
    );
}

    

    