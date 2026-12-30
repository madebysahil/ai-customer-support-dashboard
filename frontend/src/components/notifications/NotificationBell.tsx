"use client"

import { useEffect } from "react"
import { Bell } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { useUnreadCount, useNotifications, useMarkRead } from "@/hooks/useNotifications"
import { useSocket } from "@/hooks/useSocket"
import { useQueryClient } from "@tanstack/react-query"
import Link from "next/link"
import { cn } from "@/lib/utils"

interface NotificationBellProps {
  className?: string
}

export function NotificationBell({ className }: NotificationBellProps = {}) {
  const { data: countData } = useUnreadCount();
  const { data: inboxData } = useNotifications();
  const markRead = useMarkRead();
  const { socket } = useSocket();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!socket) return;
    const handleNotification = () => {
      // Optimistically update counts and inbox
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    };

    socket.on("notification:received", handleNotification);
    return () => {
      socket.off("notification:received", handleNotification);
    };
  }, [socket, queryClient]);

  const count = countData?.data?.count || 0;
  const notifications = inboxData?.data || [];

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className={cn(
            "relative rounded-md min-h-[44px] min-w-[44px] md:min-h-0 md:min-w-0 h-10 w-10 md:h-8 md:w-8 text-foreground-muted hover:text-foreground hover:bg-background-subtle",
            className
          )}
        >
          <Bell className="h-4 w-4" />
          {count > 0 && (
            <span className="absolute right-0.5 top-0.5 md:-right-1 md:-top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-surface bg-critical px-1 text-[10px] font-semibold leading-none text-white tabular-nums">
              {count > 99 ? "99+" : count}
            </span>
          )}
          <span className="sr-only">Notifications ({count} unread)</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 max-w-[calc(100vw-1rem)] p-0" align="end">
        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
          <h4 className="font-semibold text-sm text-foreground">Notifications</h4>
          {count > 0 && <span className="text-xs text-foreground-muted tabular-nums">{count} unread</span>}
        </div>
        <div className="flex flex-col max-h-[300px] overflow-y-auto">
          {notifications.length === 0 ? (
            <div className="p-4 text-center text-sm text-foreground-muted">No new notifications</div>
          ) : (
            notifications.map((n: any) => (
              <Link
                key={n.id}
                href={n.linkUrl || '/notifications'}
                onClick={() => !n.isRead && markRead.mutate(n.id)}
                className={cn(
                  "p-4 border-b border-border-subtle last:border-0 hover:bg-muted/50 transition-colors",
                  !n.isRead && "bg-primary/5"
                )}
              >
                <div className="flex flex-col gap-1">
                  <div className="flex justify-between items-start">
                    <span className={cn("text-sm font-medium", n.priorityTier === 'CRITICAL' && "text-critical")}>
                      {n.title}
                    </span>
                    {!n.isRead && <span className="h-2 w-2 bg-primary rounded-full mt-1.5 shrink-0" />}
                  </div>
                  <p className="text-xs text-foreground-muted line-clamp-2">{n.message}</p>
                  <span className="text-[10px] text-foreground-subtle mt-1 tabular-nums">{new Date(n.createdAt).toLocaleTimeString()}</span>
                </div>
              </Link>
            ))
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}
