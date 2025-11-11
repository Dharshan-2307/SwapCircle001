
'use client';

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader, CardFooter } from "@/components/ui/card";
import { Mail, AlertTriangle, Edit, Camera, Save, X, Repeat, Phone, MapPin, ChevronsUpDown, Check } from "lucide-react";
import { useUser, useFirestore } from "@/firebase";
import { query, collection, where, getDocs, limit, doc, updateDoc } from "firebase/firestore";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { UserProfile } from '@/lib/types';
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/use-toast";
import { Label } from "@/components/ui/label";
import Link from "next/link";
import { Separator } from "@/components/ui/separator";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Command, CommandInput, CommandEmpty, CommandGroup, CommandItem, CommandList } from "@/components/ui/command";
import { locations } from "@/lib/locations";
import { cn } from "@/lib/utils";


export default function ProfilePage() {
    const params = useParams<{ username: string }>();
    const firestore = useFirestore();
    const { user: currentUser, isUserLoading: isAuthLoading } = useUser();
    const router = useRouter();
    
    const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    
    const [isEditing, setIsEditing] = useState<string | null>(null);
    
    const [displayName, setDisplayName] = useState("");
    const [location, setLocation] = useState("");
    const [phoneNumber, setPhoneNumber] = useState("");

    const [isUploading, setIsUploading] = useState(false);

    const fileInputRef = useRef<HTMLInputElement>(null);
    const [openLocationPopover, setOpenLocationPopover] = useState(false);


    useEffect(() => {
        const fetchUserProfile = async () => {
            if (!params?.username || !firestore) return;
            
            if (!isAuthLoading && !currentUser) {
                router.push(`/login?redirect=/profile/${params.username}`);
                return;
            }

            setIsLoading(true);
            
            let profile: UserProfile | null = null;
            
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
            if (profile) {
                setDisplayName(profile.username);
                setLocation(profile.location || "");
                setPhoneNumber(profile.phoneNumber || "");
            }
            setIsLoading(false);
        };

        if (!isAuthLoading) {
            fetchUserProfile();
        }
    }, [params?.username, firestore, currentUser, router, isAuthLoading]);

    const handleFieldUpdate = async (field: string, value: string) => {
        if (!userProfile || !firestore) return;

        if (field === 'phoneNumber') {
            const indianPhoneNumberRegex = /^[6-9]\d{9}$/;
            if (value && !indianPhoneNumberRegex.test(value)) {
                toast({
                    variant: 'destructive',
                    title: 'Invalid Phone Number',
                    description: 'Please enter a valid 10-digit Indian phone number starting with 6, 7, 8, or 9.',
                });
                return;
            }
        }
        
        if (field === 'location' && value && !locations.includes(value)) {
             toast({
                variant: 'destructive',
                title: 'Invalid Location',
                description: 'Please select a location from the list.',
            });
            return;
        }

        const userDocRef = doc(firestore, 'users', userProfile.id);
        try {
            await updateDoc(userDocRef, { [field]: value });
            setUserProfile(prev => prev ? { ...prev, [field]: value } : null);
            toast({ title: 'Success', description: `Your ${field.replace(/([A-Z])/g, ' $1').toLowerCase()} has been updated.` });
        } catch (error) {
            toast({ variant: 'destructive', title: 'Error', description: `Could not update your ${field}.` });
        } finally {
            setIsEditing(null);
        }
    };
    
    const handleProfilePicChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file || !userProfile || !firestore) return;

        setIsUploading(true);
        toast({ title: "Uploading...", description: "Your new profile picture is being uploaded." });
        
        try {
            const apiKey = "e691cf0043f437ae9a1b12cc002b5d61";
            
            const formData = new FormData();
            formData.append('image', file);

            const response = await fetch(`https://api.imgbb.com/1/upload?key=${apiKey}`, {
                method: 'POST',
                body: formData,
            });

            if (!response.ok) throw new Error('Image upload failed.');
            
            const result = await response.json();
            const newImageUrl = result.data.url;

            const userDocRef = doc(firestore, 'users', userProfile.id);
            await updateDoc(userDocRef, { profilePictureUrl: newImageUrl });

            setUserProfile(prev => prev ? { ...prev, profilePictureUrl: newImageUrl } : null);
            toast({ title: 'Success!', description: 'Your profile picture has been updated.' });

        } catch (error) {
            console.error(error);
            toast({ variant: 'destructive', title: 'Error', description: 'Failed to upload profile picture.' });
        } finally {
            setIsUploading(false);
        }
    };
    
    const renderEditableField = (
        field: 'username' | 'phoneNumber', 
        label: string, 
        value: string, 
        setter: (val: string) => void, 
        icon: React.ReactNode
    ) => {
        const isCurrentlyEditing = isEditing === field;
        return (
            <div className="space-y-2">
                <Label className="text-primary text-sm">{label}</Label>
                <div className="flex items-center gap-2">
                    {isCurrentlyEditing ? (
                        <>
                            <Input value={value} onChange={(e) => setter(e.target.value)} className="text-lg" />
                            <Button size="icon" variant="ghost" onClick={() => handleFieldUpdate(field, value)}><Save className="h-5 w-5 text-green-600" /></Button>
                            <Button size="icon" variant="ghost" onClick={() => { setIsEditing(null); setter(userProfile?.[field] || ''); }}><X className="h-5 w-5 text-red-600" /></Button>
                        </>
                    ) : (
                        <>
                             <div className="flex items-center gap-3 text-muted-foreground flex-grow">
                                {icon}
                                <p className="text-lg text-foreground">{userProfile?.[field] || `No ${label.toLowerCase()} set`}</p>
                            </div>
                            <Button size="icon" variant="ghost" onClick={() => setIsEditing(field)}><Edit className="h-5 w-5 text-muted-foreground" /></Button>
                        </>
                    )}
                </div>
            </div>
        )
    }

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
    
    if (currentUser?.uid !== userProfile.id) {
        // This is a failsafe. Main redirect logic is in useEffect.
        return <ProfilePageSkeleton />;
    }

    return (
        <div className="w-full bg-secondary/30 pt-8 pb-20">
            <div className="container mx-auto px-4 md:px-6 flex flex-col items-center gap-4">
                <Link href="/" className="flex items-center gap-2 text-2xl font-bold">
                    <Repeat className="h-7 w-7 text-primary" />
                    <span className="text-foreground">SwapCircle</span>
                </Link>
                <Card className="w-full max-w-md shadow-xl overflow-hidden">
                    <CardHeader className="bg-card p-0">
                        <div className="relative aspect-square flex items-center justify-center">
                            <Avatar className="w-48 h-48 mb-4 border-8 border-background shadow-lg">
                                <AvatarImage src={userProfile.profilePictureUrl} alt={userProfile.username} />
                                <AvatarFallback className="text-6xl">{userProfile.username.charAt(0).toUpperCase()}</AvatarFallback>
                            </Avatar>
                            <Button
                                size="icon"
                                className="absolute bottom-12 right-[calc(50%-4.5rem)] rounded-full h-10 w-10 bg-primary hover:bg-primary/90"
                                onClick={() => fileInputRef.current?.click()}
                                disabled={isUploading}
                                title="Change profile picture"
                            >
                                {isUploading ? <div className="w-5 h-5 border-2 border-t-transparent border-white rounded-full animate-spin" /> : <Camera className="h-5 w-5" />}
                            </Button>
                            <input
                                type="file"
                                ref={fileInputRef}
                                className="hidden"
                                accept="image/*"
                                onChange={handleProfilePicChange}
                            />
                        </div>
                    </CardHeader>
                    <CardContent className="p-6 space-y-6">
                        {renderEditableField('username', 'Username', displayName, setDisplayName, <Mail className="h-5 w-5" />)}
                        <Separator />

                        {/* Location Combobox */}
                        <div className="space-y-2">
                            <Label className="text-primary text-sm">Location</Label>
                            <Popover open={openLocationPopover} onOpenChange={setOpenLocationPopover}>
                                <PopoverTrigger asChild>
                                    <Button
                                        variant="outline"
                                        role="combobox"
                                        aria-expanded={openLocationPopover}
                                        className="w-full justify-between text-lg h-auto py-2"
                                    >
                                        <span className="truncate">{location || "Select location..."}</span>
                                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-[350px] p-0">
                                    <Command>
                                        <CommandInput placeholder="Search location..." />
                                        <CommandEmpty>No location found.</CommandEmpty>
                                        <CommandList>
                                            <CommandGroup>
                                                {locations.map((loc) => (
                                                    <CommandItem
                                                        key={loc}
                                                        value={loc}
                                                        onSelect={(currentValue) => {
                                                            const newLocation = currentValue === location ? "" : currentValue;
                                                            setLocation(newLocation);
                                                            handleFieldUpdate('location', newLocation);
                                                            setOpenLocationPopover(false);
                                                        }}
                                                    >
                                                        <Check
                                                            className={cn(
                                                                "mr-2 h-4 w-4",
                                                                location === loc ? "opacity-100" : "opacity-0"
                                                            )}
                                                        />
                                                        {loc}
                                                    </CommandItem>
                                                ))}
                                            </CommandGroup>
                                        </CommandList>
                                    </Command>
                                </PopoverContent>
                            </Popover>
                        </div>

                        <Separator />
                        {renderEditableField('phoneNumber', 'Phone Number', phoneNumber, setPhoneNumber, <Phone className="h-5 w-5" />)}
                         <Separator />
                        <div className="space-y-2">
                             <Label className="text-primary text-sm">Email</Label>
                             <div className="flex items-center gap-3 text-muted-foreground">
                                <Mail className="h-5 w-5" />
                                <p className="text-lg">{userProfile.email}</p>
                            </div>
                        </div>
                    </CardContent>
                    <Separator />
                    <CardFooter className="p-4 bg-muted/50">
                        <p className="text-sm text-center italic text-muted-foreground w-full">
                            "One man's trash is another man's treasure."
                        </p>
                    </CardFooter>
                </Card>
            </div>
        </div>
    );
}

function ProfilePageSkeleton() {
    return (
        <div className="w-full bg-secondary/30 pt-8 pb-20 animate-pulse">
             <div className="container mx-auto px-4 md:px-6 flex flex-col items-center gap-4">
                 <div className="flex items-center gap-2 text-2xl font-bold">
                    <Skeleton className="h-7 w-7 rounded-full" />
                    <Skeleton className="h-7 w-40" />
                </div>
                <Card className="w-full max-w-md shadow-xl overflow-hidden">
                    <CardHeader className="bg-card p-0">
                        <div className="relative aspect-square flex items-center justify-center">
                           <Skeleton className="w-48 h-48 rounded-full" />
                        </div>
                    </CardHeader>
                    <CardContent className="p-6 space-y-8">
                        <div className="space-y-2">
                            <Skeleton className="h-4 w-24" />
                            <Skeleton className="h-8 w-full" />
                        </div>
                        <div className="space-y-2">
                            <Skeleton className="h-4 w-20" />
                            <Skeleton className="h-8 w-full" />
                        </div>
                    </CardContent>
                     <Separator />
                    <CardFooter className="p-4 bg-muted/50">
                        <Skeleton className="h-4 w-3/4 mx-auto" />
                    </CardFooter>
                </Card>
            </div>
        </div>
    );
}

    