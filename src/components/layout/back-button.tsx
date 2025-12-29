
'use client';

import { usePathname, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { useEffect, useState } from 'react';

export default function BackButton() {
  const router = useRouter();
  const pathname = usePathname();
  const [hasHistory, setHasHistory] = useState(false);
  const [hasMounted, setHasMounted] = useState(false);

  useEffect(() => {
    setHasMounted(true);
    // This check ensures window is defined, and runs only on the client
    setHasHistory(window.history.length > 2);
  }, [pathname]);
  
  if (!hasMounted) {
      return null;
  }

  // Don't render the button on the homepage
  if (pathname === '/') {
    return null;
  }

  const handleClick = () => {
    if (hasHistory) {
      router.back();
    } else {
      router.push('/');
    }
  };

  return (
    <div className="container mx-auto px-4 md:px-6 pt-4">
      <Button
        variant="ghost"
        onClick={handleClick}
        className="text-muted-foreground hover:text-foreground hover:bg-slate-800"
        aria-label="Go back"
      >
        <ArrowLeft className="mr-2 h-4 w-4" />
        Back
      </Button>
    </div>
  );
}
