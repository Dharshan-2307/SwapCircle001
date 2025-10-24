import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import Image from "next/image";
import Link from "next/link";
import { MessageSquare, Star, Award, MapPin, ChevronRight } from "lucide-react";

// Mock data for a single item
const item = { 
    id: '1', 
    name: 'Vintage Polaroid Camera', 
    category: 'Electronics', 
    condition: 'Used - Good', 
    imageUrl: 'https://picsum.photos/seed/item1/800/600', 
    imageHint: 'vintage camera',
    description: "A classic Polaroid 600 camera in fantastic working condition. Minor scuffs from normal use but the lens is clean and it produces great-looking instant photos. A real collector's item and fun to use. Film not included.",
    owner: {
        username: "janedoe",
        name: "Jane Doe",
        avatarUrl: "https://picsum.photos/seed/avatar1/100/100",
        avatarHint: "woman smiling",
        rating: 4.8,
        swaps: 23,
        location: "San Francisco, CA"
    }
};

export default function ItemDetailPage({ params }: { params: { id: string } }) {
    return (
        <div className="container mx-auto py-12 px-4 md:px-6">
            <div className="grid md:grid-cols-3 gap-8 lg:gap-12">
                <div className="md:col-span-2">
                    <Card className="overflow-hidden shadow-lg">
                        <CardContent className="p-0">
                            <Image 
                                src={item.imageUrl}
                                alt={item.name}
                                width={800}
                                height={600}
                                className="w-full object-cover"
                                data-ai-hint={item.imageHint}
                            />
                        </CardContent>
                    </Card>
                </div>
                <div className="space-y-6">
                    <div className="space-y-2">
                        <h1 className="text-3xl font-bold tracking-tight">{item.name}</h1>
                        <div className="flex gap-2">
                            <Badge variant="secondary">{item.category}</Badge>
                            <Badge variant="outline">{item.condition}</Badge>
                        </div>
                    </div>
                    <p className="text-muted-foreground text-base">{item.description}</p>
                    
                    <Separator />

                    <Card className="hover:shadow-md transition-shadow">
                        <CardContent className="p-4">
                            <Link href={`/profile/${item.owner.username}`} className="flex items-center gap-4 group">
                                <Avatar className="w-16 h-16">
                                    <AvatarImage src={item.owner.avatarUrl} data-ai-hint={item.owner.avatarHint} />
                                    <AvatarFallback>{item.owner.name.charAt(0)}</AvatarFallback>
                                </Avatar>
                                <div className="flex-grow">
                                    <p className="font-semibold text-lg group-hover:text-primary">{item.owner.name}</p>
                                    <div className="flex items-center gap-1 text-sm text-muted-foreground">
                                        <Star className="w-4 h-4 text-yellow-500 fill-current" />
                                        <span>{item.owner.rating}</span>
                                        <span className="mx-1">·</span>
                                        <Award className="w-4 h-4" />
                                        <span>{item.owner.swaps} swaps</span>
                                    </div>
                                    <div className="flex items-center gap-1 text-sm text-muted-foreground mt-1">
                                        <MapPin className="w-4 h-4" />
                                        <span>{item.owner.location}</span>
                                    </div>
                                </div>
                                <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:translate-x-1 transition-transform"/>
                            </Link>
                        </CardContent>
                    </Card>

                    <div className="flex flex-col gap-3">
                        <Button size="lg" className="w-full">Request a Trade</Button>
                        <Button size="lg" variant="outline" className="w-full"><MessageSquare className="mr-2 h-5 w-5" /> Message {item.owner.name.split(' ')[0]}</Button>
                    </div>
                </div>
            </div>
        </div>
    )
}
