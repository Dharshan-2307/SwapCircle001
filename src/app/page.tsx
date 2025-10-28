'use client';

import { Button } from "@/components/ui/button";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, PlusSquare, Search, ArrowRightLeft, MessageSquare, Mail } from "lucide-react";
import placeholderImages from '@/lib/placeholder-images.json';
import ItemCard from "@/components/item-card";
import { useCollection, useFirestore } from "@/firebase";
import { collection, limit, orderBy, query, where } from "firebase/firestore";
import { useMemoFirebase } from "@/firebase/provider";
import { Skeleton } from "@/components/ui/skeleton";
import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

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

        {/* How It Works Section */}
        <section className="py-24 bg-background">
            <div className="container mx-auto px-4 md:px-6">
                <div className="space-y-4 text-center mb-12">
                    <h2 className="text-3xl font-bold tracking-tighter sm:text-4xl">How It Works</h2>
                    <p className="text-muted-foreground md:text-xl/relaxed">Swapping made simple in four easy steps.</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                    <Card className="text-center">
                        <CardHeader>
                            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                                <PlusSquare className="h-6 w-6" />
                            </div>
                        </CardHeader>
                        <CardContent className="space-y-2">
                            <CardTitle>1. List Your Item</CardTitle>
                            <p className="text-muted-foreground">Take a photo, add a description, and post something you're ready to part with.</p>
                        </CardContent>
                    </Card>
                     <Card className="text-center">
                        <CardHeader>
                            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                                <Search className="h-6 w-6" />
                            </div>
                        </CardHeader>
                        <CardContent className="space-y-2">
                            <CardTitle>2. Browse & Discover</CardTitle>
                            <p className="text-muted-foreground">Explore a wide variety of items listed by others in the community.</p>
                        </CardContent>
                    </Card>
                     <Card className="text-center">
                        <CardHeader>
                            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                                <ArrowRightLeft className="h-6 w-6" />
                            </div>
                        </CardHeader>
                        <CardContent className="space-y-2">
                            <CardTitle>3. Propose a Trade</CardTitle>
                            <p className="text-muted-foreground">Found something you like? Offer one of your items in exchange.</p>
                        </CardContent>
                    </Card>
                     <Card className="text-center">
                        <CardHeader>
                            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                                <MessageSquare className="h-6 w-6" />
                            </div>
                        </CardHeader>
                        <CardContent className="space-y-2">
                            <CardTitle>4. Chat & Swap</CardTitle>
                            <p className="text-muted-foreground">If they accept, chat to arrange a safe and easy in-person exchange.</p>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </section>

        {/* Featured Items Section */}
        <section className="py-24 bg-card">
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

        {/* Contact Us Section */}
        <section id="contact" className="py-24 bg-secondary/20">
          <div className="container mx-auto px-4 md:px-6">
            <div className="space-y-4 text-center max-w-2xl mx-auto">
              <h2 className="text-3xl font-bold tracking-tighter sm:text-4xl">Contact Us</h2>
              <p className="text-muted-foreground md:text-xl/relaxed">Have questions or feedback? We'd love to hear from you. Reach out to our team.</p>
              <div className="flex items-center justify-center gap-2 pt-4">
                <Mail className="h-5 w-5 text-primary" />
                <a href="mailto:swapcircle@gmail.com" className="text-lg font-medium text-primary hover:underline">
                  swapcircle@gmail.com
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>
  );
}
