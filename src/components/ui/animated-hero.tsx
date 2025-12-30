"use client"

import { motion } from "framer-motion"
import Link from "next/link"
import React from "react"
import { GradientButton } from "./gradient-button";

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
    <div className="relative isolate z-10 mx-auto max-w-7xl px-6 py-24 sm:py-32 lg:px-8 lg:py-40">
      <div className="mx-auto max-w-2xl text-center">
        <h1 className="mt-10 text-4xl font-bold tracking-tight text-foreground sm:text-6xl">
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
        <div className="mt-10 flex items-center justify-center gap-x-6">
          <GradientButton asChild>
            <Link href="#how-it-works">How It Works</Link>
          </GradientButton>
          <GradientButton asChild variant="variant">
            <Link href="/items">
              Start Swapping Now
            </Link>
          </GradientButton>
        </div>
      </div>
    </div>
  )
}
