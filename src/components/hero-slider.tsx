'use client';

import { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useCollection, useFirestore } from '@/firebase';
import { collection, query, orderBy } from 'firebase/firestore';
import { useMemoFirebase } from '@/firebase/provider';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { HeroSlide } from '@/lib/types';
import { ArrowRight } from 'lucide-react';

const SLIDE_INTERVAL = 5000; // 5 seconds

export default function HeroSlider() {
    const firestore = useFirestore();
    const slidesQuery = useMemoFirebase(() => 
        query(collection(firestore, 'hero_slides'), orderBy('order', 'asc')),
        [firestore]
    );

    const { data: slides, isLoading } = useCollection<HeroSlide>(slidesQuery);
    const [currentIndex, setCurrentIndex] = useState(0);
    const timeoutRef = useRef<NodeJS.Timeout | null>(null);
    const [isHovering, setIsHovering] = useState(false);

    const resetTimeout = () => {
        if (timeoutRef.current) {
            clearTimeout(timeoutRef.current);
        }
    };

    useEffect(() => {
        if (isHovering || isLoading || !slides || slides.length <= 1) return;

        resetTimeout();
        timeoutRef.current = setTimeout(
            () => setCurrentIndex((prevIndex) => (prevIndex + 1) % slides.length),
            SLIDE_INTERVAL
        );

        return () => {
            resetTimeout();
        };
    }, [currentIndex, slides, isLoading, isHovering]);

    const goToSlide = (slideIndex: number) => {
        setCurrentIndex(slideIndex);
    };
    
    if (isLoading) {
        return <Skeleton className="w-full h-[calc(100vh-4rem)]" />;
    }

    if (!slides || slides.length === 0) {
        return (
            <section className="relative w-full h-[calc(100vh-4rem)] flex items-center justify-center text-white">
                <Image
                    src={"https://picsum.photos/seed/hero/1200/800"}
                    alt={"People happily swapping items"}
                    fill
                    className="object-cover -z-10"
                    data-ai-hint={"people swapping"}
                    priority
                />
                <div className="absolute inset-0 bg-black/50 -z-10" />
                <div className="container mx-auto px-4 md:px-6 text-center">
                    <div className="space-y-6">
                        <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tighter">
                            Give Your Things a Second Life
                        </h1>
                        <p className="text-xl text-slate-200">Trade, treasure, and transform your clutter.</p>
                        <p className="max-w-xl mx-auto text-lg text-slate-300">
                            Join a community of swappers and trade things you don't need for something you do. It's sustainable, fun, and free.
                        </p>
                        <div className="flex flex-col sm:flex-row gap-4 justify-center">
                            <Button asChild size="lg" className="shadow-lg">
                                <Link href="/items">Browse Items <ArrowRight className="ml-2 h-5 w-5" /></Link>
                            </Button>
                            <Button asChild size="lg" variant="secondary" className="shadow-lg">
                                <Link href="/items/new">List an Item</Link>
                            </Button>
                        </div>
                    </div>
                </div>
            </section>
        )
    }

    return (
        <section 
            className="relative w-full h-[calc(100vh-4rem)] overflow-hidden"
            onMouseEnter={() => setIsHovering(true)}
            onMouseLeave={() => setIsHovering(false)}
        >
            {slides.map((slide, slideIndex) => (
                <div
                    key={slide.id}
                    className={cn(
                        "absolute inset-0 w-full h-full transition-opacity duration-1000 ease-in-out",
                        slideIndex === currentIndex ? 'opacity-100 z-10' : 'opacity-0 z-0'
                    )}
                >
                    <Image
                        src={slide.bgImage}
                        alt={slide.title}
                        fill
                        className="object-cover"
                        priority={slideIndex === 0}
                    />
                    <div className="absolute inset-0 bg-black/50" />
                    <div className="relative z-20 h-full flex items-center justify-center text-white">
                        <div className="container mx-auto px-4 md:px-6 text-center">
                            <div className="space-y-6">
                                <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tighter">
                                    {slide.title}
                                </h1>
                                <p className="max-w-xl mx-auto text-lg text-slate-300">
                                    {slide.description}
                                </p>
                                <div className="flex flex-col sm:flex-row gap-4 justify-center">
                                    <Button asChild size="lg" className="shadow-lg">
                                        <Link href={slide.primaryBtnLink}>{slide.primaryBtn}</Link>
                                    </Button>
                                    {slide.secondaryBtn && slide.secondaryBtnLink && (
                                        <Button asChild size="lg" variant="secondary" className="shadow-lg">
                                            <Link href={slide.secondaryBtnLink}>{slide.secondaryBtn}</Link>
                                        </Button>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            ))}
            
            <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-20 flex gap-2">
                {slides.map((_, slideIndex) => (
                    <button
                        key={slideIndex}
                        onClick={() => goToSlide(slideIndex)}
                        className={cn(
                            "w-3 h-3 rounded-full transition-all",
                            currentIndex === slideIndex ? 'bg-white scale-125' : 'bg-white/50'
                        )}
                        aria-label={`Go to slide ${slideIndex + 1}`}
                    />
                ))}
            </div>
        </section>
    );
}
