
'use client';
import React, { useState, useRef, useEffect, useMemo, useTransition } from 'react';
import { Home, Search, PlusCircle, Package, MessageSquare } from 'lucide-react';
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
}

const defaultItems: InteractiveMenuItem[] = [
    { label: 'Home', icon: 'Home', href: '/' },
    { label: 'Browse', icon: 'Search', href: '/items' },
    { label: 'List', icon: 'PlusCircle', href: '/items/new' },
    { label: 'My Items', icon: 'Package', href: '/my-items' },
    { label: 'Inbox', icon: 'MessageSquare', href: '/inbox' },
];

const InteractiveMenu: React.FC<InteractiveMenuProps> = ({ items }) => {
  const router = useRouter();
  const pathname = usePathname();
  const [activeIndex, setActiveIndex] = useState(0);
  const [clickedIndex, setClickedIndex] = useState<number | null>(null);
  const [isPending, startTransition] = useTransition();
  const menuRef = useRef<HTMLElement>(null);


  const finalItems = useMemo(() => {
     const isValid = items && Array.isArray(items) && items.length >= 2 && items.length <= 5;
     if (!isValid) {
        return defaultItems;
     }
     return items;
  }, [items]);

  useEffect(() => {
    const matchingItemIndex = finalItems.findIndex(item => pathname === item.href);

    if (matchingItemIndex !== -1) {
      setActiveIndex(matchingItemIndex);
    } else {
        const currentBasePath = pathname.split('/')[1];
        if (currentBasePath) {
             const baseMatchIndex = finalItems.findIndex(item => item.href.startsWith(`/${currentBasePath}`));
             if (baseMatchIndex !== -1) {
                 setActiveIndex(baseMatchIndex);
                 return;
             }
        }
        setActiveIndex(pathname === '/' ? 0 : -1);
    }
  }, [pathname, finalItems]);
  
  useEffect(() => {
      const handleClickOutside = (event: MouseEvent) => {
          if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
              setClickedIndex(null);
          }
      };

      document.addEventListener('mousedown', handleClickOutside);
      return () => {
          document.removeEventListener('mousedown', handleClickOutside);
      };
  }, [menuRef]);

  const handleItemClick = (index: number, href: string) => {
    if (clickedIndex === index) {
      // If already active, navigate
      startTransition(() => {
        router.push(href);
      });
    } else {
      // If not active, just expand it
      setClickedIndex(index);
    }
  };

  return (
    <nav className={cn("menu", isPending && "opacity-70")} role="navigation" ref={menuRef}>
      {finalItems.map((item, index) => {
        const isRouteActive = index === activeIndex;
        const isClickedActive = index === clickedIndex;
        const IconComponent = iconMap[item.icon] || Home;

        return (
          <button
            key={item.label}
            className={cn('menu-item', { 
                'route-active': isRouteActive,
                'active': isClickedActive 
            })}
            onClick={() => handleItemClick(index, item.href)}
            title={item.label}
          >
            <IconComponent className="menu-icon" />
            <span className="menu-title">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
};

export { InteractiveMenu };
