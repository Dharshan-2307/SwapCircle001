
'use client';
import React, { useState, useRef, useEffect, useMemo, useTransition } from 'react';
import { Home, Briefcase, Calendar, Shield, Settings, Search, PlusCircle, Package, MessageSquare } from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';

const iconMap = {
    Home,
    Search,
    PlusCircle,
    Package,
    MessageSquare,
};

type IconName = keyof typeof iconMap;

export interface InteractiveMenuItem {
  label: string;
  icon: IconName;
  href: string;
}

export interface InteractiveMenuProps {
  items: InteractiveMenuItem[];
  accentColor?: string;
}

const defaultItems: InteractiveMenuItem[] = [
    { label: 'home', icon: 'Home', href: '/' },
    { label: 'browse', icon: 'Search', href: '/items' },
    { label: 'list', icon: 'PlusCircle', href: '/items/new' },
    { label: 'items', icon: 'Package', href: '/my-items' },
    { label: 'inbox', icon: 'MessageSquare', href: '/inbox' },
];

const defaultAccentColor = 'var(--component-active-color-default)';

const InteractiveMenu: React.FC<InteractiveMenuProps> = ({ items, accentColor }) => {
  const router = useRouter();
  const pathname = usePathname();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isVisible, setIsVisible] = useState(true);
  const [isPending, startTransition] = useTransition();


  const finalItems = useMemo(() => {
     const isValid = items && Array.isArray(items) && items.length >= 2 && items.length <= 5;
     if (!isValid) {
        console.warn("InteractiveMenu: 'items' prop is invalid or missing. Using default items.", items);
        return defaultItems;
     }
     return items;
  }, [items]);

  useEffect(() => {
    // Find the best match for the current path
    const matchingItemIndex = finalItems.findIndex(item => pathname === item.href);

    if (matchingItemIndex !== -1) {
      setActiveIndex(matchingItemIndex);
    } else {
        // Fallback for nested routes, e.g. /items/123 should match /items
        const currentBasePath = pathname.split('/')[1];
        if (currentBasePath) {
             const baseMatchIndex = finalItems.findIndex(item => item.href.startsWith(`/${currentBasePath}`));
             if (baseMatchIndex !== -1) {
                 setActiveIndex(baseMatchIndex);
                 return;
             }
        }
        // If no match, default to home if on the root page, otherwise no active index
        setActiveIndex(pathname === '/' ? 0 : -1);
    }
  }, [pathname, finalItems]);


  const textRefs = useRef<(HTMLElement | null)[]>([]);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    const setLineWidth = () => {
      const activeItemElement = itemRefs.current[activeIndex];
      const activeTextElement = textRefs.current[activeIndex];

      if (activeItemElement && activeTextElement) {
        const textWidth = activeTextElement.offsetWidth;
        activeItemElement.style.setProperty('--lineWidth', `${textWidth}px`);
      }
    };

    setLineWidth();

    window.addEventListener('resize', setLineWidth);
    return () => {
      window.removeEventListener('resize', setLineWidth);
    };
  }, [activeIndex, finalItems]);
  
  useEffect(() => {
    if (pathname !== '/') {
        setIsVisible(true);
        return;
    }
    
    const handleScroll = () => {
      const scrollPosition = window.innerHeight + window.scrollY;
      // Hide the menu when user is 100px from the bottom
      const threshold = document.documentElement.scrollHeight - 150;
      
      if (scrollPosition >= threshold) {
        setIsVisible(false);
      } else {
        setIsVisible(true);
      }
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, [pathname]);


  const handleItemClick = (index: number, href: string) => {
    setActiveIndex(index);
    startTransition(() => {
      router.push(href);
    });
  };

  const navStyle = useMemo(() => {
      const activeColor = accentColor || defaultAccentColor;
      return { '--component-active-color': activeColor } as React.CSSProperties;
  }, [accentColor]); 

  return (
    <nav
      className={cn(
        "menu transition-all duration-500 ease-in-out",
        isVisible ? "translate-y-0 opacity-100" : "translate-y-24 opacity-0",
        isPending && "opacity-70"
      )}
      role="navigation"
      style={navStyle}
    >
      {finalItems.map((item, index) => {
        const isActive = index === activeIndex;
        const IconComponent = iconMap[item.icon] || Home;

        return (
          <button
            key={item.label}
            className={`menu__item ${isActive ? 'active' : ''}`}
            onClick={() => handleItemClick(index, item.href)}
            ref={(el) => (itemRefs.current[index] = el)}
            style={{ '--lineWidth': '0px' } as React.CSSProperties} 
            disabled={isPending}
          >
            <div className="menu__icon">
              <IconComponent className="icon" />
            </div>
            <strong
              className="menu__text"
              ref={(el) => (textRefs.current[index] = el)}
            >
              {item.label}
            </strong>
          </button>
        );
      })}
    </nav>
  );
};

export {InteractiveMenu}
