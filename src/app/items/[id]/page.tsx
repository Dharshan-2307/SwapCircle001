
'use client';

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import Image from "next/image";
import Link from "next/link";
import { Star, Award, MapPin, ChevronRight, AlertTriangle, LogIn } from "lucide-react";
import { useDoc, useUser } from "@/firebase";
import { doc } from "firebase/firestore";
import { useFirestore, useMemoFirebase } from "@/firebase/provider";
import { Skeleton } from "@/components/ui/skeleton";
import { useParams, useRouter } from 'next/navigation';
import { Item, UserProfile } from "@/lib/types";
import { useState } from "react";
import RequestTradeDialog from "@/components/request-trade-dialog";
import InfoDialog from "@/components/info-dialog";

export default function ItemDetailPage() {
    const params = useParams<{ id: string }>();
    const firestore = useFirestore();
    const { user: currentUser, isUserLoading: isCurrentUserLoading } = useUser();
    const router = useRouter();

    const [isTradeDialogOpen, setIsTradeDialogOpen] = useState(false);
    const [isInfoDialogOpen, setIsInfoDialogOpen] = useState(false);

    const itemRef = useMemoFirebase(() => {
        if (!params?.id) return null;
        return doc(firestore, "items", params.id);
    }, [firestore, params?.id]);

    const { data: item, isLoading: isItemLoading } = useDoc<Item>(itemRef);

    const userProfileRef = useMemoFirebase(() => {
        if (!item?.ownerId) return null;
        return doc(firestore, "users", item.ownerId);
    }, [firestore, item?.ownerId]);

    const { data: owner, isLoading: isOwnerLoading } = useDoc<UserProfile>(userProfileRef);

    const handleTradeRequest = () => {
        if (!currentUser) {
            router.push(`/login?redirect=/items/${item?.id}`);
            return;
        }
        setIsTradeDialogOpen(true);
    }

    const handleProfileClick = (e: React.MouseEvent) => {
        e.preventDefault();
        if (!currentUser || !owner) return;

        if (currentUser.uid === owner.id) {
            router.push('/my-items');
        } else {
            setIsInfoDialogOpen(true);
        }
    };
    
    if (isCurrentUserLoading || (item && isOwnerLoading)) {
        return <ItemDetailSkeleton />;
    }

    if (!currentUser) {
        return (
            <div className="container mx-auto py-12 px-4 md:px-6 text-center">
                <div className="flex justify-center items-center flex-col gap-4 max-w-md mx-auto">
                    <LogIn className="h-12 w-12 text-muted-foreground" />
                    <h1 className="text-2xl font-bold">Please Log In</h1>
                    <p className="text-muted-foreground">You need to be logged in to view item details and make trade requests.</p>
                    <Button asChild className="w-full">
                        <Link href={`/login?redirect=/items/${params.id}`}>Log In to Continue</Link>
                    </Button>
                </div>
            </div>
        )
    }

    if (isItemLoading) {
        return <ItemDetailSkeleton />;
    }

    if (!item || !owner) {
        return (
            <div className="container mx-auto py-12 px-4 md:px-6 text-center">
                <div className="flex justify-center items-center flex-col gap-4">
                    <AlertTriangle className="h-12 w-12 text-destructive" />
                    <h1 className="text-2xl font-bold">Item Not Found</h1>
                    <p className="text-muted-foreground">This item might have been removed or the link is incorrect.</p>
                    <Button asChild>
                        <Link href="/items">Browse Other Items</Link>
                    </Button>
                </div>
            </div>
        )
    }

    const isOwnItem = currentUser?.uid === item.ownerId;

    return (
        <div className="container mx-auto py-12 px-4 md:px-6">
            {item && <RequestTradeDialog isOpen={isTradeDialogOpen} onOpenChange={setIsTradeDialogOpen} receiverItem={item} receiver={owner} />}
            <InfoDialog 
                isOpen={isInfoDialogOpen} 
                onOpenChange={setIsInfoDialogOpen}
                title="Profile Locked"
                description="You cannot view other users' profiles."
            />
            <div className="grid md:grid-cols-3 gap-8 lg:gap-12">
                <div className="md:col-span-2">
                    <Card className="overflow-hidden shadow-lg">
                        <CardContent className="p-0">
                            <Image
                                src={item.imageUrl}
                                alt={item.name}
                                width={800}
                                height={600}
                                className="w-full object-cover"
                                data-ai-hint={item.imageHint}
                            />
                        </CardContent>
                    </Card>
                </div>
                <div className="space-y-6">
                    <div className="space-y-2">
                        <h1 className="text-3xl font-bold tracking-tight">{item.name}</h1>
                        <div className="flex gap-2">
                            <Badge variant="secondary">{item.category}</Badge>
                            <Badge variant="outline">{item.condition}</Badge>
                        </div>
                    </div>
                    <p className="text-muted-foreground text-base">{item.description}</p>
                    
                    <Separator />

                    {owner && (
                        <Card className="hover:shadow-md transition-shadow">
                            <CardContent className="p-4">
                                <a href="#" onClick={handleProfileClick} className="flex items-center gap-4 group cursor-pointer">
                                    <Avatar className="w-16 h-16">
                                        <AvatarImage src={owner.profilePictureUrl} data-ai-hint={"user profile"} />
                                        <AvatarFallback>{owner.username.charAt(0).toUpperCase()}</AvatarFallback>
                                    </Avatar>
                                    <div className="flex-grow">
                                        <p className="font-semibold text-lg group-hover:text-primary">{owner.username}</p>
                                        <div className="flex items-center gap-1 text-sm text-muted-foreground">
                                            <Star className="w-4 h-4 text-yellow-500 fill-current" />
                                            <span>{owner.rating?.toFixed(1) || 'N/A'}</span>
                                            <span className="mx-1">·</span>
                                            <Award className="w-4 h-4" />
                                            <span>{owner.swapHistory?.length || 0} swaps</span>
                                        </div>
                                        <div className="flex items-center gap-1 text-sm text-muted-foreground mt-1">
                                            {owner.location && <> <MapPin className="w-4 h-4" /> <span>{owner.location}</span> </>}
                                        </div>
                                    </div>
                                    <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:translate-x-1 transition-transform"/>
                                </a>
                            </CardContent>
                        </Card>
                    )}

                    {!isOwnItem && (
                        <div className="flex flex-col gap-3">
                            <Button size="lg" className="w-full" onClick={handleTradeRequest}>Request a Trade</Button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}

function ItemDetailSkeleton() {
    return (
        <div className="container mx-auto py-12 px-4 md:px-6">
            <div className="grid md:grid-cols-3 gap-8 lg:gap-12">
                <div className="md:col-span-2">
                    <Skeleton className="w-full h-[600px] rounded-lg" />
                </div>
                <div className="space-y-6">
                    <div className="space-y-4">
                        <Skeleton className="h-10 w-3/4" />
                        <div className="flex gap-2">
                            <Skeleton className="h-6 w-24" />
                            <Skeleton className="h-6 w-32" />
                        </div>
                    </div>
                    <div className="space-y-2">
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-5/6" />
                    </div>
                    <Separator />
                    <Card>
                        <CardContent className="p-4 flex items-center gap-4">
                            <Skeleton className="w-16 h-16 rounded-full" />
                            <div className="space-y-2 flex-grow">
                                <Skeleton className="h-6 w-1/2" />
                                <Skeleton className="h-4 w-3/4" />
                            </div>
                        </CardContent>
                    </Card>
                    <div className="flex flex-col gap-3">
                        <Skeleton className="h-12 w-full" />
                        <Skeleton className="h-12 w-full" />
                    </div>
                </div>
            </div>
        </div>
    );
}
