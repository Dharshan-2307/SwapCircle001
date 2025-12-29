
'use client';

import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { useOnView } from "@/hooks/use-on-view";
import { cn } from "@/lib/utils";

export default function HowItWorks() {
  const setHeadingRef = useOnView((el) => {
    el.classList.remove('opacity-0');
    el.classList.add('animate-fade-in-up');
  });

  const createCardRef = (delay: number, animation: 'left' | 'right') => useOnView((el) => {
    el.style.animationDelay = `${delay}ms`;
    el.classList.remove('opacity-0');
    el.classList.add(animation === 'left' ? 'animate-fade-in-left' : 'animate-fade-in-right');
  });

  const card1Ref = createCardRef(100, 'left');
  const card2Ref = createCardRef(200, 'right');
  const card3Ref = createCardRef(300, 'left');
  const card4Ref = createCardRef(400, 'right');

  return (
    <section className="py-24 bg-transparent">
      <div className="container mx-auto px-4 md:px-6">
        <div 
          ref={setHeadingRef}
          className="space-y-4 text-center mb-12 opacity-0"
        >
          <h2 className="text-3xl font-bold tracking-tighter sm:text-4xl text-primary-foreground">How It Works</h2>
          <p className="md:text-xl/relaxed text-muted-foreground">Swapping made simple in four easy steps.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          <div ref={card1Ref} className="opacity-0">
            <Card className="text-center h-full flex flex-col bg-[#111827]/90 backdrop-blur-sm border-border">
              <CardContent className="space-y-2 p-6 flex-1 flex flex-col">
                <CardTitle className="text-primary-foreground">1. List Your Item</CardTitle>
                <p className="text-muted-foreground">Take a photo, add a description, and post something you're ready to part with.</p>
              </CardContent>
            </Card>
          </div>
          <div ref={card2Ref} className="opacity-0">
            <Card className="text-center h-full flex flex-col bg-[#111827]/90 backdrop-blur-sm border-border">
              <CardContent className="space-y-2 p-6 flex-1 flex flex-col">
                <CardTitle className="text-primary-foreground">2. Browse & Discover</CardTitle>
                <p className="text-muted-foreground">Explore a wide variety of items listed by others in the community.</p>
              </CardContent>
            </Card>
          </div>
          <div ref={card3Ref} className="opacity-0">
            <Card className="text-center h-full flex flex-col bg-[#111827]/90 backdrop-blur-sm border-border">
              <CardContent className="space-y-2 p-6 flex-1 flex flex-col">
                <CardTitle className="text-primary-foreground">3. Propose a Trade</CardTitle>
                <p className="text-muted-foreground">Found something you like? Offer one of your items in exchange.</p>
              </CardContent>
            </Card>
          </div>
          <div ref={card4Ref} className="opacity-0">
            <Card className="text-center h-full flex flex-col bg-[#111827]/90 backdrop-blur-sm border-border">
              <CardContent className="space-y-2 p-6 flex-1 flex flex-col">
                <CardTitle className="text-primary-foreground">4. Chat & Swap</CardTitle>
                <p className="text-muted-foreground">If they accept, chat to arrange a safe and easy in-person exchange.</p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </section>
  );
}
