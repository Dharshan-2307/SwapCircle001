'use client';

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { AlertTriangle, MapPin } from "lucide-react";
import { useDoc, useFirestore } from "@/firebase";
import { doc } from "firebase/firestore";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { UserProfile } from '@/lib/types';
import { useParams } from "next/navigation";
import { useMemoFirebase } from "@/firebase/provider";


export default function UserPage() {
    const params = useParams<{ userId: string }>();
    const firestore = useFirestore();
    
    const userProfileRef = useMemoFirebase(() => {
        if (!params?.userId || !firestore) return null;
        return doc(firestore, "users", params.userId as string);
    }, [params?.userId, firestore]);
    
    const { data: userProfile, isLoading } = useDoc<UserProfile>(userProfileRef);

    if (isLoading) {
        return <UserPageSkeleton />;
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
        );
    }
    

    return (
        <div className="w-full bg-secondary/30 pt-8 pb-20">
            <div className="container mx-auto px-4 md:px-6 flex flex-col items-center gap-4">
                <Card className="w-full max-w-sm shadow-xl overflow-hidden">
                    <CardHeader className="bg-card p-6 flex flex-col items-center justify-center text-center space-y-4">
                        <Avatar className="w-32 h-32 border-4 border-background shadow-lg">
                            <AvatarImage src={userProfile.profilePictureUrl} alt={userProfile.username} />
                            <AvatarFallback className="text-5xl">{userProfile.username.charAt(0).toUpperCase()}</AvatarFallback>
                        </Avatar>
                        <div className="space-y-1">
                            <h1 className="text-2xl font-bold">{userProfile.username}</h1>
                            {userProfile.location && (
                                <div className="flex items-center justify-center gap-2 text-muted-foreground">
                                    <MapPin className="h-4 w-4" />
                                    <span>{userProfile.location}</span>
                                </div>
                            )}
                        </div>
                    </CardHeader>
                    <CardContent className="p-6">
                        <p className="text-sm text-center italic text-muted-foreground w-full">
                           A member of the SwapCircle community.
                        </p>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}

function UserPageSkeleton() {
    return (
        <div className="w-full bg-secondary/30 pt-8 pb-20 animate-pulse">
             <div className="container mx-auto px-4 md:px-6 flex flex-col items-center gap-4">
                <Card className="w-full max-w-sm shadow-xl overflow-hidden">
                     <CardHeader className="bg-card p-6 flex flex-col items-center justify-center text-center space-y-4">
                           <Skeleton className="w-32 h-32 rounded-full" />
                           <div className="space-y-2">
                             <Skeleton className="h-8 w-40" />
                             <Skeleton className="h-5 w-24 mx-auto" />
                           </div>
                    </CardHeader>
                    <CardContent className="p-6">
                         <Skeleton className="h-4 w-3/4 mx-auto" />
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}