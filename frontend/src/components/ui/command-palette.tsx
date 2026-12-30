"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { Search, LayoutDashboard, MessageSquare, Ticket, Users, BarChart3, BookOpen, Settings, Sparkles, Bell, UserRound, UserCog } from "lucide-react"
import * as DialogPrimitive from "@radix-ui/react-dialog"
import { Input } from "@/components/ui/input"
import { useAuth } from "@/contexts/AuthContext"

export function CommandPalette({ open, onOpenChange }: { open: boolean, onOpenChange: (open: boolean) => void }) {
  const router = useRouter()
  const { user } = useAuth()
  const [search, setSearch] = React.useState("")
  const [activeIndex, setActiveIndex] = React.useState(0)
  const inputRef = React.useRef<HTMLInputElement>(null)

  const isAdmin = user?.role === "ADMINISTRATOR"

  const items = [
    { title: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    { title: "Inbox", href: "/chats", icon: MessageSquare },
    { title: "AI Assistant", href: "/ai", icon: Sparkles },
    { title: "Tickets", href: "/tickets", icon: Ticket },
    { title: "Customers", href: "/customers", icon: Users },
    { title: "Knowledge Base", href: "/knowledge", icon: BookOpen },
    { title: "Analytics", href: "/analytics", icon: BarChart3 },
    { title: "Notifications", href: "/notifications", icon: Bell },
    ...(isAdmin ? [{ title: "Team", href: "/users", icon: UserCog }] : []),
    { title: "Profile", href: "/profile", icon: UserRound },
    { title: "Settings", href: "/settings", icon: Settings },
  ]

  const filtered = items.filter((item) => item.title.toLowerCase().includes(search.toLowerCase()))

  const navigateTo = (href: string) => {
    router.push(href)
    onOpenChange(false)
  }

  React.useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 100)
    } else {
      setSearch("")
      setActiveIndex(0)
    }
  }, [open])

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/45 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content className="fixed left-[50%] top-[16%] z-50 w-[calc(100%-2rem)] max-w-xl translate-x-[-50%] overflow-hidden rounded-xl border bg-surface p-0 shadow-modal duration-150 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0">
          <DialogPrimitive.Title className="sr-only">Go to a page</DialogPrimitive.Title>
          <DialogPrimitive.Description className="sr-only">Search the available sections in Kova.</DialogPrimitive.Description>
          <div className="flex items-center border-b border-border-subtle px-4 bg-background-subtle">
            <Search className="h-5 w-5 text-foreground-muted mr-2" />
            <Input 
              ref={inputRef}
              aria-label="Search pages"
              role="combobox"
              aria-expanded={open}
              aria-controls="command-page-results"
              aria-activedescendant={filtered[activeIndex] ? `command-result-${activeIndex}` : undefined}
              onKeyDown={(event) => {
                if (event.key === "ArrowDown") {
                  event.preventDefault()
                  setActiveIndex((index) => Math.min(index + 1, filtered.length - 1))
                } else if (event.key === "ArrowUp") {
                  event.preventDefault()
                  setActiveIndex((index) => Math.max(index - 1, 0))
                } else if (event.key === "Enter" && filtered[activeIndex]) {
                  event.preventDefault()
                  navigateTo(filtered[activeIndex].href)
                }
              }}
              className="h-14 border-0 focus-visible:ring-0 bg-transparent px-0 text-base shadow-none" 
              placeholder="Search pages..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setActiveIndex(0) }}
            />
          </div>
          <div id="command-page-results" role="listbox" aria-label="Pages" className="max-h-[350px] overflow-y-auto p-2">
            {filtered.length === 0 && (
              <p className="p-8 text-center text-sm text-foreground-muted">No pages match that search.</p>
            )}
            {filtered.map((item) => (
              <button
                key={item.href}
                id={`command-result-${filtered.indexOf(item)}`}
                role="option"
                aria-selected={filtered.indexOf(item) === activeIndex}
                className={`flex w-full items-center gap-3 rounded-lg px-4 py-3 text-sm text-left transition-colors font-medium text-foreground ${filtered.indexOf(item) === activeIndex ? "bg-background-subtle" : "hover:bg-background-subtle"}`}
                onMouseEnter={() => setActiveIndex(filtered.indexOf(item))}
                onClick={() => navigateTo(item.href)}
              >
                <item.icon className="h-5 w-5 text-foreground-muted" />
                {item.title}
              </button>
            ))}
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
