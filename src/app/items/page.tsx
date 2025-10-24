import ItemCard from '@/components/item-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Search } from 'lucide-react';

const mockItems = [
  { id: '1', name: 'Vintage Polaroid Camera', category: 'Electronics', condition: 'Used - Good', imageUrl: 'https://picsum.photos/seed/item1/400/300', imageHint: 'vintage camera' },
  { id: '2', name: 'Mountain Bike', category: 'Sports', condition: 'Used - Like New', imageUrl: 'https://picsum.photos/seed/item2/400/300', imageHint: 'blue bicycle' },
  { id: '3', name: 'Acoustic Guitar', category: 'Music', condition: 'Used - Fair', imageUrl: 'https://picsum.photos/seed/item3/400/300', imageHint: 'acoustic guitar' },
  { id: '4', name: 'Leather Backpack', category: 'Fashion', condition: 'New', imageUrl: 'https://picsum.photos/seed/item4/400/300', imageHint: 'leather backpack' },
  { id: '5', name: 'Potted Succulent', category: 'Home', condition: 'New', imageUrl: 'https://picsum.photos/seed/item5/400/300', imageHint: 'potted plant' },
  { id: '6', name: 'Classic Book Set', category: 'Books', condition: 'Used - Good', imageUrl: 'https://picsum.photos/seed/item6/400/300', imageHint: 'stack books' },
  { id: '7', name: 'Red Teapot', category: 'Home', condition: 'Used - Like New', imageUrl: 'https://picsum.photos/seed/item7/400/300', imageHint: 'red teapot' },
  { id: '8', name: 'Wool Scarf', category: 'Fashion', condition: 'New', imageUrl: 'https://picsum.photos/seed/item8/400/300', imageHint: 'wool scarf' },
];

const categories = ['All', 'Electronics', 'Sports', 'Music', 'Fashion', 'Home', 'Books', 'Other'];
const conditions = ['All', 'New', 'Used - Like New', 'Used - Good', 'Used - Fair'];

export default function ItemsPage() {
  return (
    <div className="container mx-auto py-12 px-4 md:px-6">
      <div className="space-y-4 mb-8">
        <h1 className="text-4xl font-bold tracking-tight">Discover Items</h1>
        <p className="text-muted-foreground text-lg">Find something new to you. Start a trade today.</p>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-4 mb-8 p-4 bg-card border rounded-lg shadow-sm">
        <div className="relative flex-grow">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
          <Input placeholder="Search for items..." className="pl-10" />
        </div>
        <Select defaultValue="All">
          <SelectTrigger className="w-full md:w-[180px]">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            {categories.map(cat => <SelectItem key={cat} value={cat}>{cat}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select defaultValue="All">
          <SelectTrigger className="w-full md:w-[180px]">
            <SelectValue placeholder="Condition" />
          </SelectTrigger>
          <SelectContent>
            {conditions.map(con => <SelectItem key={con} value={con}>{con}</SelectItem>)}
          </SelectContent>
        </Select>
        <Input placeholder="Location (e.g. City)" className="w-full md:w-[180px]" />
        <Button className="w-full md:w-auto">Apply Filters</Button>
      </div>

      {/* Items Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
        {mockItems.map(item => (
          <ItemCard key={item.id} item={item} />
        ))}
      </div>

       {/* Pagination */}
      <div className="flex justify-center mt-12">
        <Button variant="outline">Load More</Button>
      </div>
    </div>
  );
}
