'use client';

import { markNotificationsReadAction } from '@/features/notification/notification-actions';
import { notificationKeys } from '@/features/notification/notification-cache';
import { readJson } from '@/lib/readResponse';
import useSWR from 'swr';
import Link from 'next/link';
import { Bell, ShoppingCart, MessageSquare, UserPlus, Circle, CheckCircle2, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import AdminEmptyState from '@/components/admin/AdminEmptyState';
import AdminErrorState from '@/components/admin/AdminErrorState';

const ICON_MAP = {
  order: ShoppingCart,
  review: MessageSquare,
  user: UserPlus,
};

const COLOR_MAP = {
  order: 'border-border bg-muted text-foreground',
  review: 'border-border bg-muted text-foreground',
  user: 'border-border bg-muted text-foreground',
};

const fetcher = (url) => fetch(url).then(readJson);

export default function AdminNotificationsClient({ initialData }) {
  const { data, error, isLoading, mutate } = useSWR(notificationKeys.list, fetcher, { fallbackData: initialData });

  const notifications = data?.success ? data.data : [];
  const loading = isLoading && !data;

  // SWR puts the previous list back if this fails, and reloads the list either way.
  async function markRead(payload, matches) {
    try {
      await mutate(
        async () => {
          const result = await markNotificationsReadAction(payload);
          if (!result?.success) throw new Error(result?.error || 'Could not update notifications');
        },
        {
          optimisticData: (current = data) => current?.data
            ? { ...current, data: current.data.map((n) => (matches(n) ? { ...n, isRead: true } : n)) }
            : current,
          populateCache: false,
          rollbackOnError: true,
        }
      );
    } catch (error) {
      console.error('Failed to mark notifications as read', error);
      toast.error(error.message || 'Could not update notifications');
    }
  }

  const markAsRead = (id) => markRead({ id }, (n) => n._id === id);
  const markAllRead = () => markRead({ all: true }, () => true);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Notifications</h1>
          <p className="text-muted-foreground text-sm mt-1">View and manage all your store notifications.</p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/admin" className={cn("inline-flex items-center justify-center rounded-md border border-border bg-background h-8 px-3 text-xs font-medium shadow-sm hover:bg-muted hover:text-foreground transition-colors")}>
            <ArrowLeft className="size-3.5 mr-1.5" />
            Back to Dashboard
          </Link>
          <Button variant="default" size="sm" onClick={markAllRead} disabled={notifications.every(n => n.isRead) || loading}>
            Mark All as Read
          </Button>
        </div>
      </div>

      {error ? (
        <AdminErrorState
          title="Failed to load notifications"
          description="Could not connect to the notifications service. Please try again."
          onRetry={() => mutate()}
        />
      ) : (
        <Card className="rounded-2xl border-border bg-card shadow-xs">
          <CardContent className="p-0">
            {loading ? (
              <div className="flex flex-col divide-y divide-border/40">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="flex items-start gap-4 p-4 sm:p-6">
                    <Skeleton className="size-10 shrink-0 rounded-xl" />
                    <div className="flex flex-1 flex-col gap-2">
                      <Skeleton className="h-4 w-3/4 rounded-md" />
                      <Skeleton className="h-3 w-1/4 rounded-md" />
                    </div>
                  </div>
                ))}
              </div>
            ) : notifications.length > 0 ? (
              <div className="flex flex-col divide-y divide-border/40">
                {notifications.map((notification) => {
                  const Icon = ICON_MAP[notification.type] || Bell;
                  const colorClass = COLOR_MAP[notification.type] || 'text-muted-foreground bg-muted';

                  return (
                    <div
                      key={notification._id}
                      className={cn(
                        "group relative flex items-start gap-4 p-4 transition-colors hover:bg-muted/50 sm:p-6",
                        !notification.isRead && "bg-muted/20"
                      )}
                    >
                      {!notification.isRead && (
                        <div className="absolute left-2 top-1/2 -translate-y-1/2">
                          <Circle className="size-2 fill-primary text-primary" />
                        </div>
                      )}
                      <div className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl border", colorClass)}>
                        <Icon className="size-5" />
                      </div>
                      <div className="flex flex-1 flex-col gap-1.5">
                        <Link 
                          href={notification.link} 
                          className={cn("text-sm font-semibold leading-tight text-foreground hover:underline", !notification.isRead && "text-foreground")}
                          onClick={() => markAsRead(notification._id)}
                        >
                          {notification.message}
                        </Link>
                        {/* Node and the browser can format the same time slightly differently. */}
                        <span className="text-xs text-muted-foreground" suppressHydrationWarning>
                          {new Date(notification.createdAt).toLocaleDateString('en-PK', { timeZone: 'Asia/Karachi', weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })} at {new Date(notification.createdAt).toLocaleTimeString('en-PK', { timeZone: 'Asia/Karachi' })}
                        </span>
                      </div>
                      {!notification.isRead && (
                         <Button 
                          variant="ghost"
                          size="icon"
                          onClick={() => markAsRead(notification._id)}
                          className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-foreground"
                          title="Mark as read"
                         >
                           <CheckCircle2 className="size-5" />
                         </Button>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <AdminEmptyState
                icon={Bell}
                title="No notifications yet"
                description="You're all caught up! Orders, reviews, and customer activities will show up here."
                className="border-0 shadow-none p-12"
              />
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
