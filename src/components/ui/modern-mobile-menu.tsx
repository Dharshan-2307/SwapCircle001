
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
}

const defaultItems: InteractiveMenuItem[] = [
    { label: 'home', icon: 'Home', href: '/' },
    { label: 'browse', icon: 'Search', href: '/items' },
    { label: 'list', icon: 'PlusCircle', href: '/items/new' },
    { label: 'items', icon: 'Package', href: '/my-items' },
    { label: 'inbox', icon: 'MessageSquare', href: '/inbox' },
];

const InteractiveMenu: React.FC<InteractiveMenuProps> = ({ items }) => {
  const router = useRouter();
  const pathname = usePathname();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPending, startTransition] = useTransition();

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

  const handleItemClick = (index: number, href: string) => {
    setActiveIndex(index);
    startTransition(() => {
      router.push(href);
    });
  };

  return (
    <nav
      className={cn("diamond-menu", isPending && "opacity-70")}
      role="navigation"
    >
      {finalItems.map((item, index) => {
        const isActive = index === activeIndex;
        const IconComponent = iconMap[item.icon] || Home;

        return (
          <button
            key={item.label}
            className={`diamond-item ${isActive ? 'active' : ''}`}
            onClick={() => handleItemClick(index, item.href)}
            disabled={isPending}
            title={item.label}
          >
            <div className="diamond-icon">
              <IconComponent size={32} />
            </div>
          </button>
        );
      })}
    </nav>
  );
};

export {InteractiveMenu}
