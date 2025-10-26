'use client';

import { Button } from "@/components/ui/button";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import placeholderImages from '@/lib/placeholder-images.json';
import ItemCard from "@/components/item-card";
import { useCollection, useFirestore } from "@/firebase";
import { collection, limit, orderBy, query, where } from "firebase/firestore";
import { useMemoFirebase } from "@/firebase/provider";
import { Skeleton } from "@/components/ui/skeleton";
import { useMemo } from "react";

export default function Home() {
  const heroImage = placeholderImages.placeholderImages.find(p => p.id === 'hero');

  const firestore = useFirestore();
  const featuredItemsQuery = useMemoFirebase(() => 
    query(collection(firestore, 'items'), where('status', '==', 'available'), limit(4)), 
    [firestore]
  );
  const { data: items, isLoading } = useCollection(featuredItemsQuery);

  const featuredItems = useMemo(() => {
    if (!items) return [];
    // Sort by createdAt descending on the client
    return [...items].sort((a, b) => b.createdAt.toDate() - a.createdAt.toDate());
  }, [items]);

  return (
      <main>
        {/* Hero Section */}
        <section className="relative w-full py-24 md:py-32 lg:py-40 bg-secondary/20">
          <div className="container mx-auto px-4 md:px-6 grid md:grid-cols-2 gap-10 items-center">
            <div className="space-y-6 text-center md:text-left">
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tighter text-foreground">
                Give Your Things a Second Life
              </h1>
              <p className="max-w-xl mx-auto md:mx-0 text-lg text-muted-foreground">
                Join a community of swappers and trade things you don't need for something you do. It's sustainable, fun, and free.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center md:justify-start">
                <Button asChild size="lg" className="shadow-lg">
                  <Link href="/items">Browse Items <ArrowRight className="ml-2 h-5 w-5" /></Link>
                </Button>
                <Button asChild size="lg" variant="secondary" className="shadow-lg">
                  <Link href="/items/new">List an Item</Link>
                </Button>
              </div>
            </div>
            <div className="relative flex justify-center">
              <Image
                src={heroImage?.imageUrl || "https://picsum.photos/seed/hero/600/400"}
                alt={heroImage?.description || "People happily swapping items"}
                width={600}
                height={400}
                className="rounded-xl shadow-2xl"
                data-ai-hint={heroImage?.imageHint || "people swapping"}
                priority
              />
            </div>
          </div>
        </section>

        {/* Featured Items Section */}
        <section className="py-24 bg-background">
          <div className="container mx-auto px-4 md:px-6">
            <div className="space-y-4 text-center">
              <h2 className="text-3xl font-bold tracking-tighter sm:text-4xl">Recently Listed Items</h2>
              <p className="text-muted-foreground md:text-xl/relaxed">Find your next treasure. New items are added every day.</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-12">
              {isLoading ? (
                 Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="space-y-2">
                    <Skeleton className="h-48 w-full" />
                    <Skeleton className="h-6 w-3/4" />
                    <div className="flex justify-between">
                      <Skeleton className="h-5 w-20" />
                      <Skeleton className="h-5 w-24" />
                    </div>
                  </div>
                ))
              ) : (
                featuredItems && featuredItems.map(item => (
                  <ItemCard key={item.id} item={item} />
                ))
              )}
            </div>
            <div className="text-center mt-12">
              <Button asChild variant="outline">
                <Link href="/items">View All Items</Link>
              </Button>
            </div>
          </div>
        </section>
      </main>
  );
}
