
'use client';

import { useState, useEffect } from 'react';
import { Popover, PopoverTrigger, PopoverContent } from './ui/popover';
import { Button } from './ui/button';
import { Bell, Loader2 } from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import { getNotificationsAction, markNotificationsReadAction } from '@/app/actions';
import type { Notification } from '@/lib/notifications-db';
import { Badge } from './ui/badge';
import { ScrollArea } from './ui/scroll-area';
import { useRouter } from 'next/navigation';

export function Notifications() {
    const { user, loading } = useAuth();
    const router = useRouter();
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [isPopoverOpen, setIsPopoverOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(false);

    useEffect(() => {
        if (!user) return;

        const fetchNotifications = async () => {
            setIsLoading(true);
            const res = await getNotificationsAction(user.id);
            if (res.success && res.data) {
                setNotifications(res.data);
                setUnreadCount(res.data.filter(n => !n.isRead).length);
            }
            setIsLoading(false);
        };

        fetchNotifications();
        // Simple polling for new notifications
        const interval = setInterval(fetchNotifications, 30000); // Poll every 30 seconds
        return () => clearInterval(interval);

    }, [user]);

    const handleOpenChange = async (open: boolean) => {
        setIsPopoverOpen(open);
        if (open && unreadCount > 0) {
            // Mark as read on the backend
            await markNotificationsReadAction(user!.id);
            // Optimistically update the UI
            setUnreadCount(0);
            setNotifications(notifications.map(n => ({...n, isRead: true})));
        }
    };
    
    const handleNotificationClick = (notification: Notification) => {
        setIsPopoverOpen(false);
        router.push(notification.link);
    }

    if (loading || !user) {
        return null;
    }

    return (
        <Popover open={isPopoverOpen} onOpenChange={handleOpenChange}>
            <PopoverTrigger asChild>
                <Button variant="outline" size="icon" className="relative">
                    <Bell className="h-5 w-5" />
                    {unreadCount > 0 && (
                        <Badge variant="destructive" className="absolute -top-2 -right-2 h-6 w-6 rounded-full flex items-center justify-center p-0">
                            {unreadCount}
                        </Badge>
                    )}
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-80 p-0" align="end">
                <div className="p-4 font-semibold border-b">Notifications</div>
                <ScrollArea className="h-80">
                    {isLoading && notifications.length === 0 ? (
                        <div className="flex items-center justify-center h-full text-muted-foreground">
                           <Loader2 className="h-5 w-5 animate-spin" />
                        </div>
                    ) : notifications.length > 0 ? (
                        <div className="divide-y">
                            {notifications.map(n => (
                                <div 
                                    key={n.id} 
                                    className={`p-4 text-sm cursor-pointer hover:bg-muted/50 ${!n.isRead ? 'bg-primary/5' : ''}`}
                                    onClick={() => handleNotificationClick(n)}
                                >
                                    <p><span className="font-bold">{n.fromUserName}</span> {n.message}</p>
                                    <p className="text-xs text-muted-foreground mt-1">
                                        {new Date(n.timestamp).toLocaleString()}
                                    </p>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="flex items-center justify-center h-full text-muted-foreground">
                            <p>No new notifications</p>
                        </div>
                    )}
                </ScrollArea>
            </PopoverContent>
        </Popover>
    );
}
