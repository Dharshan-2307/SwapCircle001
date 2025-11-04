import Link from 'next/link';
import Image from 'next/image';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Item } from '@/lib/types';

type ItemCardProps = {
  item: Item;
};

const ItemCard = ({ item }: ItemCardProps) => {
  const blurDataURL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mOM+P/9HwAE/gJ/wG0eRgAAAABJRU5ErkJggg==';
  
  // Prioritize the thumbnail URL for faster loading on list pages.
  const imageUrl = item.thumbnailUrl || item.imageUrl;

  return (
    <Link href={`/items/${item.id}`} className="block">
      <Card className="overflow-hidden group transition-all duration-300 hover:shadow-xl hover:-translate-y-1">
        <CardContent className="p-0">
          <div className="relative">
            <Image
              src={imageUrl}
              alt={item.name}
              width={400}
              height={300}
              className="object-cover w-full h-48 group-hover:scale-105 transition-transform duration-300"
              data-ai-hint={item.imageHint}
              placeholder="blur"
              blurDataURL={blurDataURL}
            />
          </div>
          <div className="p-4 space-y-2">
            <h3 className="font-semibold text-lg truncate">{item.name}</h3>
            <div className="flex justify-between items-center">
              <Badge variant="secondary">{item.category}</Badge>
              <Badge variant="outline">{item.condition}</Badge>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
};

export default ItemCard;
