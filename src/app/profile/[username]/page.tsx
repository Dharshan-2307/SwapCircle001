
'use client';

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { Mail, User, AlertTriangle } from "lucide-react";
import { useUser, useFirestore } from "@/firebase";
import { query, collection, where, getDocs, limit } from "firebase/firestore";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { UserProfile } from '@/lib/types';
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function ProfilePage() {
    const params = useParams<{ username: string }>();
    const firestore = useFirestore();
    const { user: currentUser, isUserLoading: isAuthLoading } = useUser();
    const router = useRouter();
    
    const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    
    useEffect(() => {
        const fetchUserProfile = async () => {
            if (!params?.username || !firestore) return;

            // Redirect non-owners trying to view other profiles.
            if(currentUser && currentUser.uid !== params.username && !isAuthLoading) {
                 router.push('/items');
                 return;
            }

            setIsLoading(true);
            
            let profile: UserProfile | null = null;
            
            // It's better to fetch by UID since the route is /profile/{user.uid}
            const usersCollection = collection(firestore, "users");
            const q = query(usersCollection, where("id", "==", params.username), limit(1));
            
            try {
                const querySnapshot = await getDocs(q);
                if (!querySnapshot.empty) {
                    profile = { id: querySnapshot.docs[0].id, ...querySnapshot.docs[0].data() } as UserProfile;
                }
            } catch (error) {
                console.error("Error fetching user profile:", error);
            }

            setUserProfile(profile);
            setIsLoading(false);
        };

        // Only run fetch logic when auth state is resolved.
        if(!isAuthLoading){
            fetchUserProfile();
        }
    }, [params?.username, firestore, currentUser, router, isAuthLoading]);

    if (isLoading || isAuthLoading) {
        return <ProfilePageSkeleton />;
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
    
    // Ensure the current user can only see their own profile.
    if (!currentUser || currentUser.uid !== userProfile.id) {
         router.push('/login'); // Or show an unauthorized message
         return <ProfilePageSkeleton />;
    }

    return (
        <div className="container mx-auto py-12 px-4 md:px-6 flex justify-center">
            <Card className="w-full max-w-md">
                <CardContent className="p-8 flex flex-col items-center text-center">
                    <Avatar className="w-28 h-28 mb-6 border-4 border-primary/20">
                        <AvatarImage src={userProfile.profilePictureUrl} alt={userProfile.username} />
                        <AvatarFallback>{userProfile.username.charAt(0).toUpperCase()}</AvatarFallback>
                    </Avatar>
                    
                    <div className="flex items-center gap-3">
                         <User className="h-6 w-6 text-muted-foreground" />
                         <h1 className="text-3xl font-bold">{userProfile.username}</h1>
                    </div>
                    
                    <div className="flex items-center gap-3 mt-2 text-muted-foreground">
                        <Mail className="h-5 w-5" />
                        <p className="text-lg">{userProfile.email}</p>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}


function ProfilePageSkeleton() {
    return (
        <div className="container mx-auto py-12 px-4 md:px-6 flex justify-center animate-pulse">
            <Card className="w-full max-w-md">
                <CardContent className="p-8 flex flex-col items-center text-center">
                    <Skeleton className="w-28 h-28 rounded-full mb-6" />
                    <Skeleton className="h-8 w-40 mb-3" />
                    <Skeleton className="h-6 w-52" />
                </CardContent>
            </Card>
        </div>
    );
}
