
'use client';

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Bell, Mail } from "lucide-react";
import { useUser, useFirestore, useCollection, updateDocumentNonBlocking } from "@/firebase";
import { collection, query, orderBy, doc } from "firebase/firestore";
import { useMemoFirebase } from "@/firebase/provider";
import { Notification } from "@/lib/types";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import { ScrollArea } from "../ui/scroll-area";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { formatDistanceToNow } from 'date-fns';

export function Notifications() {
  const { user } = useUser();
  const firestore = useFirestore();

  const notificationsQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(
        collection(firestore, 'users', user.uid, 'notifications'), 
        orderBy('createdAt', 'desc')
    );
  }, [firestore, user]);

  const { data: notifications } = useCollection<Notification>(notificationsQuery);
  const unreadCount = notifications?.filter(n => !n.read).length || 0;

  const handleNotificationClick = (notification: Notification) => {
    if (!user || !firestore) return;
    if (!notification.read) {
        const notifRef = doc(firestore, 'users', user.uid, 'notifications', notification.id);
        updateDocumentNonBlocking(notifRef, { read: true });
    }
  };

  return (
    <Popover>
        <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="relative rounded-full"
              aria-label="Notifications"
            >
              <Bell size={20} strokeWidth={2} aria-hidden="true" />
              {unreadCount > 0 && (
                <Badge className="absolute -top-1 -right-1 h-5 w-5 justify-center p-0">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </Badge>
              )}
            </Button>
        </PopoverTrigger>
        <PopoverContent className="w-80 p-0">
            <div className="p-2 border-b">
                <h3 className="font-medium text-sm">Notifications</h3>
            </div>
            <ScrollArea className="h-96">
                {notifications && notifications.length > 0 ? (
                    notifications.map(notif => (
                        <Link key={notif.id} href={notif.link} passHref legacyBehavior>
                           <a 
                             onClick={() => handleNotificationClick(notif)} 
                             className={cn(
                                "block p-3 hover:bg-accent",
                                !notif.read && "bg-accent/50"
                             )}
                           >
                                <div className="flex items-start gap-3">
                                    <div className={cn("mt-1 h-2 w-2 rounded-full", !notif.read ? "bg-primary" : "bg-transparent")}></div>
                                    <div className="flex-1">
                                        <p className="font-semibold text-sm">{notif.title}</p>
                                        <p className="text-xs text-muted-foreground">{notif.description}</p>
                                        <p className="text-xs text-muted-foreground mt-1">
                                            {formatDistanceToNow(notif.createdAt.toDate(), { addSuffix: true })}
                                        </p>
                                    </div>
                                </div>
                            </a>
                        </Link>
                    ))
                ) : (
                    <div className="p-8 text-center text-sm text-muted-foreground">
                        <Mail className="h-8 w-8 mx-auto mb-2" />
                        <p>You have no new notifications.</p>
                    </div>
                )}
            </ScrollArea>
        </PopoverContent>
    </Popover>
  );
}

    