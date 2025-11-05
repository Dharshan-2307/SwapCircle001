
'use client';

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { UploadCloud } from "lucide-react";
import { useUser, useFirestore } from "@/firebase";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { useToast } from "@/hooks/use-toast";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useEffect, useMemo, useState } from "react";
import { uploadImage } from "@/firebase/storage";
import Image from "next/image";
import { cn } from "@/lib/utils";

const categories = ['Electronics', 'Sports', 'Music', 'Fashion', 'Home', 'Books', 'Other'];
const conditions = ['New', 'Used - Like New', 'Used - Good', 'Used - Fair'];

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

const itemSchema = z.object({
  name: z.string().min(3, "Item name must be at least 3 characters long."),
  category: z.string({ required_error: "Please select a category." }),
  condition: z.string({ required_error: "Please select a condition." }),
  image: z.instanceof(File, { message: "Please upload an image file." })
           .refine(file => file.size < MAX_FILE_SIZE, `Image must be less than ${MAX_FILE_SIZE / 1024 / 1024}MB.`),
  description: z.string().min(10, "Description must be at least 10 characters long."),
  district: z.string().min(2, "District must be at least 2 characters long."),
  state: z.string().min(2, "State must be at least 2 characters long."),
  pincode: z.string().regex(/^\d{6}$/, "Pin code must be 6 digits."),
});

type ItemFormValues = z.infer<typeof itemSchema>;

export default function NewItemPage() {
    const { user, isUserLoading } = useUser();
    const firestore = useFirestore();
    const router = useRouter();
    const { toast } = useToast();
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [isDragging, setIsDragging] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const form = useForm<ItemFormValues>({
        resolver: zodResolver(itemSchema),
        defaultValues: {
            name: "",
            description: "",
            district: "",
            state: "",
            pincode: "",
        },
    });

    useEffect(() => {
        if (!isUserLoading && !user) {
            router.push('/login?redirect=/items/new');
        }
    }, [isUserLoading, user, router]);

    const itemsCollection = useMemo(() => {
        if (!firestore) return null;
        return collection(firestore, "items");
    }, [firestore]);
    
    const onSubmit = async (data: ItemFormValues) => {
        if (!user || !itemsCollection) {
            toast({ variant: "destructive", title: "Error", description: "You must be logged in to list an item." });
            return;
        }

        setIsSubmitting(true);
        toast({
            title: "Listing your item...",
            description: "Please wait while we upload your image and save the details.",
        });
        
        try {
            // Step 1: Upload the image and get the URLs.
            const { url, thumbUrl } = await uploadImage(data.image);

            // Step 2: Add the document to Firestore with the image URLs.
            await addDoc(itemsCollection, {
                name: data.name,
                category: data.category,
                condition: data.condition,
                description: data.description,
                district: data.district,
                state: data.state,
                pincode: data.pincode,
                imageUrl: url,
                thumbnailUrl: thumbUrl,
                ownerId: user.uid,
                ownerUsername: user.displayName || user.email?.split('@')[0],
                createdAt: serverTimestamp(),
                imageHint: 'custom item',
                status: 'available'
            });
            
            // Step 3: Show success and redirect only after both steps complete.
            toast({
                title: "Success!",
                description: "Your item has been listed.",
            });

            router.push("/items");

        } catch (error: any) {
            console.error("Error adding document: ", error);
            toast({
                variant: "destructive",
                title: "Uh oh! Something went wrong.",
                description: error.message || "Could not list your item. Please try again.",
            });
        } finally {
           // Re-enable the form regardless of success or failure.
           setIsSubmitting(false);
        }
    };
    
    const processFile = (file: File) => {
        if (file) {
            form.setValue("image", file, { shouldValidate: true });
            const reader = new FileReader();
            reader.onloadend = () => {
                setImagePreview(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    }

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if(file) processFile(file);
    }
    
    const handleDragEnter = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(true);
    };

    const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.currentTarget.contains(e.relatedTarget as Node)) {
            return;
        }
        setIsDragging(false);
    };

    const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(true);
    };

    const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);

        const file = e.dataTransfer.files?.[0];
        if (file) {
            processFile(file);
        }
    };

    if (isUserLoading || (!user && !isUserLoading)) {
        return (
             <div className="container max-w-2xl mx-auto py-12 px-4 md:px-6">
                <div className="space-y-4 mb-8 text-center">
                    <h1 className="text-4xl font-bold tracking-tight">List a New Item</h1>
                    <p className="text-muted-foreground text-lg">Loading...</p>
                </div>
            </div>
        )
    }

    return (
        <div 
            className="container max-w-2xl mx-auto py-12 px-4 md:px-6"
            onDragEnter={handleDragEnter}
            onDragLeave={handleDragLeave}
            onDragOver={handleDragOver}
            onDrop={handleDrop}
        >
            <div className="space-y-4 mb-8 text-center">
                <h1 className="text-4xl font-bold tracking-tight">List a New Item</h1>
                <p className="text-muted-foreground text-lg">Share something great with the community.</p>
            </div>
            <Form {...form}>
                <form 
                    onSubmit={form.handleSubmit(onSubmit)} 
                    className="space-y-6"
                >
                    <fieldset disabled={isSubmitting} className="space-y-6">
                        <FormField
                            control={form.control}
                            name="name"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Item Name</FormLabel>
                                    <FormControl>
                                        <Input placeholder="e.g., Vintage Polaroid Camera" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <FormField
                                control={form.control}
                                name="category"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Category</FormLabel>
                                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                                            <FormControl>
                                                <SelectTrigger><SelectValue placeholder="Select a category" /></SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                {categories.map(cat => <SelectItem key={cat} value={cat}>{cat}</SelectItem>)}
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="condition"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Condition</FormLabel>
                                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                                            <FormControl>
                                                <SelectTrigger><SelectValue placeholder="Select a condition" /></SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                {conditions.map(con => <SelectItem key={con} value={con}>{con}</SelectItem>)}
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>
                        <FormField
                            control={form.control}
                            name="image"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Item Photo</FormLabel>
                                    <FormControl>
                                        <div className="flex items-center justify-center w-full">
                                            <Label 
                                                htmlFor="dropzone-file" 
                                                className={cn("flex flex-col items-center justify-center w-full h-64 border-2 border-dashed rounded-lg cursor-pointer bg-card hover:bg-accent/50 transition-colors", {
                                                    'border-primary bg-accent/50': isDragging,
                                                    'cursor-not-allowed opacity-50': isSubmitting,
                                                })}
                                            >
                                                {imagePreview ? (
                                                    <div className="relative w-full h-full">
                                                        <Image src={imagePreview} alt="Preview" layout="fill" objectFit="contain" className="rounded-lg" />
                                                    </div>
                                                ) : (
                                                    <div className="flex flex-col items-center justify-center pt-5 pb-6">
                                                        <UploadCloud className="w-8 h-8 mb-4 text-muted-foreground" />
                                                        <p className="mb-2 text-sm text-muted-foreground"><span className="font-semibold">Click to upload</span> or drag and drop</p>
                                                        <p className="text-xs text-muted-foreground">PNG, JPG, or GIF (MAX. 10MB)</p>
                                                    </div>
                                                )}
                                                <Input id="dropzone-file" type="file" className="hidden" accept="image/png, image/jpeg, image/gif" onChange={handleImageChange} disabled={isSubmitting} />
                                            </Label>
                                        </div> 
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="description"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Description</FormLabel>
                                    <FormControl>
                                        <Textarea placeholder="Tell everyone about your item. What makes it special?" rows={5} {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                         <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            <FormField
                                control={form.control}
                                name="district"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>District</FormLabel>
                                        <FormControl>
                                            <Input placeholder="e.g., Manhattan" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                             <FormField
                                control={form.control}
                                name="state"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>State</FormLabel>
                                        <FormControl>
                                            <Input placeholder="e.g., New York" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                             <FormField
                                control={form.control}
                                name="pincode"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Pin Code</FormLabel>
                                        <FormControl>
                                            <Input placeholder="e.g., 10001" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>
                    </fieldset>
                    <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
                        {isSubmitting ? 'Listing Item...' : 'List My Item'}
                    </Button>
                </form>
            </Form>
        </div>
    );
}

    
