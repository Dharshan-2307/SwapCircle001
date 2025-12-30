"use client"

import { Button } from "@/components/ui/button"
import { motion } from "framer-motion"
import { MoveRight } from "lucide-react"
import Link from "next/link"
import React from "react"

export function Hero() {
  const titles = [
    "amazing",
    "new",
    "valuable",
    "sustainable",
    "community-driven",
  ]
  const [titleIndex, setTitleIndex] = React.useState(0)

  React.useEffect(() => {
    const interval = setInterval(() => {
      setTitleIndex((prev) => (prev + 1) % titles.length)
    }, 2000)
    return () => clearInterval(interval)
  }, [titles.length])

  return (
    <div className="relative isolate z-10 mx-auto max-w-7xl px-6 py-24 sm:py-32 lg:flex lg:items-center lg:gap-x-10 lg:px-8 lg:py-40">
      <div className="mx-auto max-w-2xl lg:mx-0 lg:flex-auto">
        <div className="flex">
          <div className="relative flex items-center gap-x-4 rounded-full px-4 py-1 text-sm leading-6 text-foreground ring-1 ring-border">
            <span className="font-semibold text-primary">SwapCircle v1.0</span>
            <span className="h-4 w-px bg-border" aria-hidden="true" />
            <Link
              href="/contact"
              className="flex items-center gap-x-1"
            >
              <span className="absolute inset-0" aria-hidden="true" />
              Discover Our Vision
              <MoveRight className="-mr-1 h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
        <h1 className="mt-10 max-w-lg text-4xl font-bold tracking-tight text-foreground sm:text-6xl">
          Swap for something{" "}
          <motion.span
            key={titles[titleIndex]}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="text-primary dark:text-cyan-400 inline-block"
          >
            {titles[titleIndex]}
          </motion.span>
        </h1>
        <p className="mt-6 text-lg leading-8 text-muted-foreground">
          SwapCircle streamlines bartering. Discover amazing items, propose
          trades, and connect with your community – making exchange easier,
          faster, and more sustainable than ever.
        </p>
        <div className="mt-10 flex items-center gap-x-6">
          <Button asChild>
            <Link href="#how-it-works">How It Works</Link>
          </Button>
          <Button asChild variant="secondary">
            <Link href="/items">
              Start Swapping Now <span aria-hidden="true">→</span>
            </Link>
          </Button>
        </div>
      </div>
    </div>
  )
}