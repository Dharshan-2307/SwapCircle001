
'use client';

import { Button } from "@/components/ui/button";
import Link from "next/link";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import HeroSlider from "@/components/hero-slider";
import HowItWorks from "@/components/how-it-works";
import { WebGLShader } from "@/components/ui/web-gl-shader";
import { Repeat } from "lucide-react";

export default function Home() {
  
  const faqs = [
    {
      question: "How does swapping work?",
      answer: "It's simple! List an item you'd like to trade, browse items from others, and propose a trade. If the other person accepts, you can chat to arrange an in-person exchange. It's a great way to find new treasures without spending money."
    },
    {
      question: "Is it free to use SwapCircle?",
      answer: "Yes, SwapCircle is completely free to use. Our goal is to build a community around sustainable consumption. There are no listing fees or transaction costs."
    },
    {
      question: "How do I arrange the exchange?",
      answer: "Once a trade is accepted, you can use our secure messaging system to chat with the other person. We recommend meeting in a public place, like a coffee shop or community center, to ensure a safe and comfortable swap."
    },
    {
      question: "What can I list for a swap?",
      answer: "You can list almost anything that's in good condition! Popular categories include books, clothing, electronics, and home goods. Please refrain from listing illegal items, services, or anything that violates our community guidelines."
    },
    {
      question: "What if I have a problem with a trade?",
      answer: "We encourage open communication between users to resolve any issues. If you can't reach a resolution, you can contact our support team through the contact form on our website. We're here to help ensure every swap is a positive experience."
    }
  ];

  return (
      <div className="relative">
        <WebGLShader />
        <div className="relative z-10">
          <main>
             <div className="relative">
                <HeroSlider />
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="flex items-center gap-4 text-white pointer-events-auto bg-black/30 p-6 rounded-lg backdrop-blur-sm">
                        <Repeat className="h-16 w-16 text-primary" />
                        <h1 className="text-6xl font-bold tracking-tight">SwapCircle</h1>
                    </div>
                </div>
            </div>

            {/* How It Works Section */}
            <HowItWorks />

            {/* FAQ Section */}
            <section id="faq" className="py-24 bg-transparent">
              <div className="container mx-auto px-4 md:px-6 max-w-3xl">
                <div className="space-y-4 text-center mb-12">
                  <h2 className="text-3xl font-bold tracking-tighter sm:text-4xl text-primary-foreground">Frequently Asked Questions</h2>
                  <p className="text-muted-foreground md:text-xl/relaxed">Have questions? We've got answers.</p>
                </div>
                <Accordion type="single" collapsible className="w-full">
                  {faqs.map((faq, i) => (
                    <AccordionItem key={i} value={`item-${i + 1}`}>
                      <AccordionTrigger className="text-lg font-semibold text-left text-primary-foreground">{faq.question}</AccordionTrigger>
                      <AccordionContent className="text-base text-muted-foreground">
                        {faq.answer}
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </div>
            </section>
          </main>
        </div>
      </div>
  );
}
