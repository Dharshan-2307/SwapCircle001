
'use client';

import { useState, useEffect } from 'react';

/**
 * A custom React hook that detects the vertical scroll direction ('up' or 'down').
 * @returns {'up' | 'down' | null} The current scroll direction.
 */
export function useScrollDirection() {
  const [scrollDirection, setScrollDirection] = useState<'up' | 'down' | null>(null);

  useEffect(() => {
    let lastScrollY = window.scrollY;
    // Tweak this value to your liking
    const scrollThreshold = 10; 

    const updateScrollDirection = () => {
      const scrollY = window.scrollY;
      const direction = scrollY > lastScrollY ? 'down' : 'up';

      // Only update if scrolling more than the threshold and the direction has changed
      if (Math.abs(scrollY - lastScrollY) > scrollThreshold && direction !== scrollDirection) {
        setScrollDirection(direction);
      }
      
      // Always update lastScrollY
      lastScrollY = scrollY > 0 ? scrollY : 0;
    };

    // Add event listener
    window.addEventListener('scroll', updateScrollDirection);

    // Clean up event listener
    return () => {
      window.removeEventListener('scroll', updateScrollDirection);
    };
  }, [scrollDirection]); // Re-run effect if scrollDirection changes

  return scrollDirection;
}
