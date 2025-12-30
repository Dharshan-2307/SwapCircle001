"use client";

import { cn } from "@/lib/utils";
import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useTheme } from "next-themes";
import { Lightbulb } from "lucide-react";

export default function CinematicSwitch() {
    const { theme, setTheme } = useTheme();
    const [mounted, setMounted] = useState(false);

    // Prevent hydration mismatch
    useEffect(() => setMounted(true), []);
    if (!mounted) return null;

    const isDark = theme === "dark";

    return (
        <div className="flex items-center gap-3">
            {/* Bulb Icon */}
            <Lightbulb 
                size={18} 
                className={cn(
                    "transition-all duration-300",
                    isDark ? "text-emerald-400 fill-emerald-400/20" : "text-zinc-400"
                )} 
            />
            
            {/* Switch Container */}
            <div
                className="flex items-center gap-3 p-2 rounded-xl bg-zinc-900/50 border border-zinc-800 backdrop-blur-sm shadow-xl cursor-pointer"
                onClick={() => setTheme(isDark ? "light" : "dark")}
            >
                <span className={cn(
                    "text-[10px] font-bold tracking-tighter transition-colors duration-300",
                    !isDark ? "text-zinc-400" : "text-zinc-700"
                )}>
                    OFF
                </span>

                <motion.div
                    className="relative w-12 h-6 rounded-full shadow-inner"
                    initial={false}
                    animate={{
                        backgroundColor: isDark ? "#064e3b" : "#27272a",
                    }}
                    transition={{ duration: 0.3 }}
                >
                    <motion.div
                        className="absolute top-1 left-1 w-4 h-4 rounded-full border border-white/10 shadow-md"
                        initial={false}
                        animate={{
                            x: isDark ? 24 : 0,
                            backgroundColor: isDark ? "#34d399" : "#52525b",
                        }}
                        transition={{ type: "spring", stiffness: 500, damping: 30 }}
                    >
                        <div className="absolute top-0.5 left-1 w-1.5 h-0.5 bg-white/30 rounded-full blur-[1px]" />
                    </motion.div>
                </motion.div>

                <span className={cn(
                    "text-[10px] font-bold tracking-tighter transition-colors duration-300",
                    isDark ? "text-emerald-400 drop-shadow-[0_0_8px_rgba(52,211,153,0.5)]" : "text-zinc-700"
                )}>
                    ON
                </span>
            </div>
        </div>
    );
}