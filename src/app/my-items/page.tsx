
'use client';

import { useUser, useFirestore, useCollection, deleteDocumentNonBlocking } from "@/firebase";
import { collection, query, where, doc, writeBatch, getDocs, or } from "firebase/firestore";
import { useMemoFirebase } from "@/firebase/provider";
import { useRouter } from "next/navigation";
import { Item } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Trash2, AlertTriangle, PlusCircle, Package } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Skeleton } from "@/components/ui/skeleton";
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
import { useEffect, useState } from "react";

export default function MyItemsPage() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const router = useRouter();
  const [isDeleting, setIsDeleting] = useState<string | null>(null);

  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/login?redirect=/my-items');
    }
  }, [isUserLoading, user, router]);

  const myItemsQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(collection(firestore, "items"), where("ownerId", "==", user.uid));
  }, [firestore, user]);

  const { data: myItems, isLoading } = useCollection<Item>(myItemsQuery);

  const handleRemoveItem = async (itemId: string) => {
    if (!firestore) return;
    setIsDeleting(itemId);
    toast({
        title: "Removing Item...",
        description: "Please wait while we remove the item and related trades.",
    });

    try {
        const batch = writeBatch(firestore);

        // 1. Reference to the item being deleted
        const itemRef = doc(firestore, 'items', itemId);

        // 2. Find all trades involving this item
        const tradesRef = collection(firestore, 'trades');
        const tradesQuery = query(
            tradesRef,
            or(
                where('proposerItemId', '==', itemId),
                where('receiverItemId', '==', itemId)
            )
        );
        const tradesSnapshot = await getDocs(tradesQuery);

        // 3. Add deletion of associated trades to the batch
        tradesSnapshot.forEach((tradeDoc) => {
            batch.delete(tradeDoc.ref);
        });

        // 4. Add deletion of the item itself to the batch
        batch.delete(itemRef);

        // 5. Commit the batch
        await batch.commit();

        toast({
            title: "Item Removed Successfully",
            description: "Your item and all its associated trades have been deleted.",
        });

    } catch (error) {
        console.error("Error removing item and trades:", error);
        toast({
            variant: "destructive",
            title: "Error",
            description: "Could not remove the item. Please try again.",
        });
    } finally {
        setIsDeleting(null);
    }
  };


  if (isUserLoading || isLoading) {
    return <MyItemsSkeleton />;
  }

  if (!user) {
    return null; // Redirect is handled by useEffect
  }
  
  const sortedItems = myItems?.sort((a, b) => b.createdAt.toDate() - a.createdAt.toDate());

  return (
    <div className="container mx-auto py-12 px-4 md:px-6">
      <div className="space-y-4 mb-8">
        <h1 className="text-4xl font-bold tracking-tight">My Listed Items</h1>
        <p className="text-muted-foreground text-lg">Manage the items you've shared with the community.</p>
      </div>

      {sortedItems && sortedItems.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {sortedItems.map(item => (
            <Card key={item.id} className="flex flex-col">
              <CardContent className="p-0">
                <Link href={`/items/${item.id}`}>
                  <Image
                    src={item.thumbnailUrl || item.imageUrl}
                    alt={item.name}
                    width={400}
                    height={300}
                    className="object-cover w-full h-48"
                  />
                </Link>
              </CardContent>
              <div className="p-4 flex flex-col flex-grow">
                 <h3 className="font-semibold text-lg truncate flex-grow">{item.name}</h3>
                 <p className="text-sm text-muted-foreground capitalize">{item.status}</p>
                 <div className="mt-4 flex gap-2">
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="destructive" size="sm" className="w-full" disabled={isDeleting === item.id}>
                          {isDeleting === item.id ? (
                            <div className="w-4 h-4 border-2 border-t-transparent border-white rounded-full animate-spin mr-2" />
                          ) : (
                            <Trash2 className="mr-2 h-4 w-4" />
                          )}
                           {isDeleting === item.id ? 'Deleting...' : 'Delete'}
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Are you sure you want to delete this item?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This action cannot be undone. This will permanently remove "{item.name}" and any active or pending trades associated with it.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => handleRemoveItem(item.id)}
                            className="bg-destructive hover:bg-destructive/90"
                          >
                            Yes, Delete Item
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                 </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <div className="text-center py-16 border-2 border-dashed rounded-lg">
            <Package className="mx-auto h-12 w-12 text-muted-foreground" />
            <h3 className="mt-4 text-lg font-semibold">You haven't listed any items yet</h3>
            <p className="mt-1 text-sm text-muted-foreground">List an item to start swapping with the community.</p>
            <div className="mt-6">
                <Button asChild>
                    <Link href="/items/new">
                        <PlusCircle className="mr-2 h-4 w-4" />
                        List Your First Item
                    </Link>
                </Button>
            </div>
        </div>
      )}
    </div>
  );
}

function MyItemsSkeleton() {
  return (
    <div className="container mx-auto py-12 px-4 md:px-6">
      <div className="space-y-4 mb-8">
        <Skeleton className="h-10 w-1/3" />
        <Skeleton className="h-6 w-1/2" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i}>
            <CardContent className="p-0">
              <Skeleton className="h-48 w-full" />
            </CardContent>
            <div className="p-4 space-y-2">
              <Skeleton className="h-6 w-3/4" />
              <Skeleton className="h-5 w-1/4" />
              <Skeleton className="h-9 w-full mt-2" />
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
