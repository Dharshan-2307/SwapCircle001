
'use client';
import ItemCard from '@/components/item-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Search } from 'lucide-react';
import { useCollection, useFirestore } from '@/firebase';
import { collection, query, limit } from 'firebase/firestore';
import { useMemo, useState } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { useMemoFirebase } from '@/firebase/provider';
import { Item } from '@/lib/types';
import Link from 'next/link';

const categories = ['All', 'Electronics', 'Fashion', 'Home', 'Books', 'Sports', 'Tools', 'Hobbies', 'Other'];
const conditions = ['All', 'New', 'Used - Like New', 'Used - Good', 'Used - Fair'];

export default function ItemsPage() {
  const firestore = useFirestore();
  const [searchTerm, setSearchTerm] = useState('');
  const [category, setCategory] = useState('All');
  const [condition, setCondition] = useState('All');
  const [location, setLocation] = useState('');

  const itemsQuery = useMemoFirebase(() => {
    return query(collection(firestore, 'items'));
  }, [firestore]);

  const { data: items, isLoading } = useCollection<Item>(itemsQuery);

  const featuredItems = useMemo(() => {
    if (!items) return [];
    // Filter for available items and sort by createdAt descending on the client
    return items
      .filter(item => item.status === 'available' && item.createdAt)
      .sort((a, b) => b.createdAt.toDate() - a.createdAt.toDate())
      .slice(0, 4);
  }, [items]);
  
  const filteredItems = useMemo(() => {
    if (!items) return [];

    return items.filter(item => {
      const searchMatch = searchTerm ? item.name.toLowerCase().includes(searchTerm.toLowerCase()) : true;
      const locationMatch = location ? (item.location || '').toLowerCase().includes(location.toLowerCase()) : true;
      const categoryMatch = category !== 'All' ? item.category === category : true;
      const conditionMatch = condition !== 'All' ? item.condition === condition : true;
      const statusMatch = item.status === 'available';

      return searchMatch && locationMatch && categoryMatch && conditionMatch && statusMatch;
    }).sort((a, b) => {
        if (!a.createdAt || !b.createdAt) return 0;
        return b.createdAt.toDate() - a.createdAt.toDate()
    });

  }, [items, searchTerm, location, category, condition]);


  return (
    <div className="container mx-auto py-12 px-4 md:px-6">
      {/* Featured Items Section */}
        <section className="py-12">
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
          </div>
        </section>

      <div className="space-y-4 mb-8">
        <h1 className="text-4xl font-bold tracking-tight">Discover All Items</h1>
        <p className="text-muted-foreground text-lg">Find something new to you. Start a trade today.</p>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-4 mb-8 p-4 bg-card border rounded-lg shadow-sm">
        <div className="relative flex-grow">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
          <Input 
            placeholder="Search for items..." 
            className="pl-10" 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger className="w-full md:w-[180px]">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            {categories.map(cat => <SelectItem key={cat} value={cat}>{cat}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={condition} onValueChange={setCondition}>
          <SelectTrigger className="w-full md:w-[180px]">
            <SelectValue placeholder="Condition" />
          </SelectTrigger>
          <SelectContent>
            {conditions.map(con => <SelectItem key={con} value={con}>{con}</SelectItem>)}
          </SelectContent>
        </Select>
        <Input 
          placeholder="Location" 
          className="w-full md:w-[220px]" 
          value={location}
          onChange={(e) => setLocation(e.target.value)}
        />
      </div>

      {/* Items Grid */}
      {isLoading ? (
         <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="h-48 w-full" />
              <Skeleton className="h-6 w-3/4" />
              <div className="flex justify-between">
                <Skeleton className="h-5 w-20" />
                <Skeleton className="h-5 w-24" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {filteredItems && filteredItems.map(item => (
              <ItemCard key={item.id} item={item} />
            ))}
          </div>
          {(!filteredItems || filteredItems.length === 0) && (
            <div className="text-center py-16 text-muted-foreground">
              <p className="text-lg font-semibold">No items found.</p>
              <p>Try adjusting your filters or check back later!</p>
            </div>
          )}
        </>
      )}

       {/* Pagination - Simplified for now */}
      <div className="flex justify-center mt-12">
        <Button variant="outline" disabled>Load More</Button>
      </div>
    </div>
  );
}
