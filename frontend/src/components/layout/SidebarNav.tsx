"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  LayoutDashboard,
  Users,
  MessageSquare,
  Ticket,
  BarChart3,
  BookOpen,
  Settings,
  Bell,
  Sparkles,
  UserCog,
  ChevronLeft,
  ChevronRight
} from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { KovaLogo } from "@/components/ui/KovaLogo"
import { useAuth } from "@/contexts/AuthContext"

interface SidebarNavProps extends React.HTMLAttributes<HTMLElement> {
  inDrawer?: boolean
}

export function SidebarNav({ className, inDrawer = false, ...props }: SidebarNavProps) {
  const pathname = usePathname()
  const { user } = useAuth()
  const [isCollapsed, setIsCollapsed] = React.useState(false)
  const [mounted, setMounted] = React.useState(false)
  const isAdmin = user?.role === "ADMINISTRATOR"

  React.useEffect(() => {
    setMounted(true)
    const stored = localStorage.getItem("sidebar-collapsed")
    if (stored) {
      setIsCollapsed(stored === "true")
    }
  }, [])

  const toggleCollapse = () => {
    const newState = !isCollapsed
    setIsCollapsed(newState)
    localStorage.setItem("sidebar-collapsed", String(newState))
  }

  const topItems = [
    { title: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  ]

  const conversationsItems = [
    { title: "Inbox", href: "/chats", icon: MessageSquare },
    { title: "AI Assistant", href: "/ai", icon: Sparkles },
  ]
  
  const supportItems = [
    { title: "Tickets", href: "/tickets", icon: Ticket },
    { title: "Customers", href: "/customers", icon: Users },
    { title: "Knowledge Base", href: "/knowledge", icon: BookOpen },
  ]

  const insightsItems = [
    { title: "Analytics", href: "/analytics", icon: BarChart3 },
  ]

  const adminItems = [
    { title: "Team", href: "/users", icon: UserCog },
  ]

  const bottomItems = [
    { title: "Notifications", href: "/notifications", icon: Bell },
    { title: "Settings", href: "/settings", icon: Settings },
  ]

  const NavGroup = ({ title, items }: { title?: string, items: any[] }) => (
    <div className={inDrawer ? "mb-2.5" : "mb-4"}>
      {title && !isCollapsed && (
        <h4 className={cn("px-6 text-[11px] font-semibold tracking-wider text-foreground-muted uppercase", inDrawer ? "mb-1" : "mb-2")}>
          {title}
        </h4>
      )}
      <div className={inDrawer ? "space-y-0.5" : "space-y-1"}>
        {items.map((item) => {
          const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href));
          return (
            <Link key={item.href} href={item.href} className="block group">
              <span
                className={cn(
                  "relative flex items-center rounded-md px-3 mx-3 text-sm font-medium transition-colors duration-150 ease-out",
                  inDrawer ? "py-1.5" : "py-2",
                  isActive
                    ? "bg-primary/10 text-primary"
                    : "text-foreground-muted hover:bg-background hover:text-foreground",
                  isCollapsed && !inDrawer && "justify-center"
                )}
                title={isCollapsed && !inDrawer ? item.title : undefined}
              >
                <item.icon className={cn("h-[18px] w-[18px] shrink-0", !(isCollapsed && !inDrawer) && "mr-3", isActive ? "text-primary" : "text-foreground-muted")} />
                {!(isCollapsed && !inDrawer) && <span className="truncate">{item.title}</span>}
              </span>
            </Link>
          )
        })}
      </div>
    </div>
  )

  // Prevent layout shift by rendering a placeholder matching default state before hydration
  if (!mounted) {
    return (
      <nav className={cn("flex flex-col h-full bg-surface", inDrawer ? "w-full border-r-0" : "border-r w-[240px]", className)} {...props}>
        <div className={cn("px-6 flex items-center gap-3 h-8", inDrawer ? "mt-3 mb-3" : "mb-6 mt-4")}>
          <KovaLogo size={24} />
        </div>
      </nav>
    )
  }

  const collapsed = isCollapsed && !inDrawer

  return (
    <nav className={cn("flex flex-col h-full bg-surface transition-all duration-300", inDrawer ? "w-full border-r-0" : cn("border-r", collapsed ? "w-[80px]" : "w-[240px]"), className)} {...props}>
      <div className={cn("px-5 flex items-center justify-between h-8 shrink-0", inDrawer ? "mt-3 mb-3 pr-12" : "mb-6 mt-4")}>
        <div className={cn("flex items-center gap-3 overflow-hidden", collapsed && "justify-center w-full")}>
          <KovaLogo size={24} />
          {!collapsed && <h2 className="text-base font-semibold tracking-tight text-foreground truncate">Kova</h2>}
        </div>
      </div>
      
      <div className="flex-1 overflow-y-auto overflow-x-hidden min-h-0">
        <NavGroup items={topItems} />
        <NavGroup title="Conversations" items={conversationsItems} />
        <NavGroup title="Support" items={supportItems} />
        <NavGroup title="Insights" items={insightsItems} />
        {isAdmin && <NavGroup title="Admin" items={adminItems} />}
      </div>

      <div className={cn("mt-auto border-t border-border-subtle/50", inDrawer ? "pt-2 pb-3" : "pt-4 pb-4 border-t-0")}>
        <NavGroup items={bottomItems} />
        {!inDrawer && (
          <div className={cn("px-4 mt-2 flex", collapsed ? "justify-center" : "justify-end")}>
            <Button variant="ghost" size="icon" onClick={toggleCollapse} className="h-8 w-8 text-foreground-muted">
              {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </Button>
          </div>
        )}
      </div>
    </nav>
  )
}
