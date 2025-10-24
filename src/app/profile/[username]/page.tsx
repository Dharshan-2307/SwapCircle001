'use client';

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Star, Award, MapPin, CalendarDays, MessageCircle } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import ItemCard from "@/components/item-card";
import { useDoc, useUser } from "@/firebase";
import { doc, getFirestore } from "firebase/firestore";
import { useMemo } from "react";
import { Skeleton } from "@/components/ui/skeleton";

const mockReviewsData = [
    { from: "Mike R.", rating: 5, comment: "Great swap! The guitar was exactly as described. Super friendly and easy to coordinate with.", avatar: "https://picsum.photos/seed/avatar2/100/100", imageHint: "man glasses"},
    { from: "Chen W.", rating: 5, comment: "Jane is a wonderful person to trade with. Very communicative and kind. Highly recommended!", avatar: "https://picsum.photos/seed/101/100/100", imageHint: "person smiling"}
];

const mockListings = [
    { id: '1', name: 'Vintage Polaroid Camera', category: 'Electronics', condition: 'Used - Good', imageUrl: 'https://picsum.photos/seed/item1/400/300', imageHint: 'vintage camera' },
    { id: '6', name: 'Classic Book Set', category: 'Books', condition: 'Used - Good', imageUrl: 'https://picsum.photos/seed/item6/400/300', imageHint: 'stack books' },
];

export default function ProfilePage({ params }: { params: { username: string } }) {
    const firestore = getFirestore();
    const { user: currentUser } = useUser();
    
    const userProfileRef = useMemo(() => {
        if (!params.username) return null;
        return doc(firestore, "users", params.username);
    }, [firestore, params.username]);

    const { data: userProfile, isLoading } = useDoc(userProfileRef);

    if (isLoading) {
        return <ProfileSkeleton />
    }

    if (!userProfile) {
        return (
            <div className="container mx-auto py-12 px-4 md:px-6 text-center">
                <h1 className="text-2xl font-bold">User not found</h1>
                <p className="text-muted-foreground">This profile could not be loaded.</p>
            </div>
        )
    }

    const isOwnProfile = currentUser?.uid === userProfile.id;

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
                            {!isOwnProfile && <Button variant="outline" className="mt-4"><MessageCircle className="mr-2 h-4 w-4"/> Message</Button>}
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="p-6 space-y-4 text-sm">
                            {userProfile.location && <div className="flex items-center gap-2 text-muted-foreground"><MapPin className="w-4 h-4"/><span>{userProfile.location}</span></div>}
                            <div className="flex items-center gap-2 text-muted-foreground"><CalendarDays className="w-4 h-4"/><span>Joined {new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</span></div>
                            <div className="flex items-center gap-2 text-muted-foreground"><Star className="w-4 h-4"/><span>{userProfile.rating} average rating ({mockReviewsData.length} reviews)</span></div>
                            <div className="flex items-center gap-2 text-muted-foreground"><Award className="w-4 h-4"/><span>{userProfile.swapHistory?.length || 0} successful swaps</span></div>
                            {userProfile.bio && <p className="pt-2 text-foreground">{userProfile.bio}</p>}
                        </CardContent>
                    </Card>
                </div>

                {/* Right Content - Tabs */}
                <div className="md:col-span-2">
                    <Tabs defaultValue="listings" className="w-full">
                        <TabsList className="grid w-full grid-cols-2">
                            <TabsTrigger value="listings">Listings ({mockListings.length})</TabsTrigger>
                            <TabsTrigger value="reviews">Reviews ({mockReviewsData.length})</TabsTrigger>
                        </TabsList>
                        <TabsContent value="listings" className="mt-6">
                           <div className="grid sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-6">
                             {mockListings.map(item => <ItemCard key={item.id} item={item} />)}
                             {mockListings.length === 0 && <p className="text-muted-foreground col-span-full text-center py-8">This user has no active listings.</p>}
                           </div>
                        </TabsContent>
                        <TabsContent value="reviews" className="mt-6 space-y-6">
                            {mockReviewsData.map((review, i) => (
                                <Card key={i}>
                                    <CardContent className="p-6">
                                        <div className="flex items-start gap-4">
                                            <Avatar>
                                                <AvatarImage src={review.avatar} data-ai-hint={review.imageHint} />
                                                <AvatarFallback>{review.from.charAt(0)}</AvatarFallback>
                                            </Avatar>
                                            <div className="flex-grow">
                                                <div className="flex justify-between items-center">
                                                    <p className="font-semibold">{review.from}</p>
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
                            ))}
                        </TabsContent>
                    </Tabs>
                </div>
            </div>
        </div>
    );
}


function ProfileSkeleton() {
    return (
        <div className="container mx-auto py-12 px-4 md:px-6">
            <div className="grid md:grid-cols-3 gap-8">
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
