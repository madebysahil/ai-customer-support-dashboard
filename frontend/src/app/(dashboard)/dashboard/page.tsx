"use client"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { EmptyState } from "@/components/ui/empty-state"
import { MetricCard } from "@/components/ui/metric-card"
import { Badge } from "@/components/ui/badge"
import { useRouter } from "next/navigation"
import {
  MessageSquare,
  Ticket,
  Activity,
  BrainCircuit,
  ChevronRight
} from "lucide-react"

import { useAiMetrics } from "@/hooks/useAnalytics"
import { useTickets, Ticket as TicketType } from "@/hooks/useTickets"
import { useChats } from "@/hooks/useChats"

export default function DashboardPage() {
  const router = useRouter()
  const { data: aiMetrics, isLoading: aiLoading, isError: aiError } = useAiMetrics()
  
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  const today = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
  const { data: ticketsData, isLoading: ticketsLoading, isError: ticketsError } = useTickets({ status: 'OPEN' })
  const { data: highPriorityTickets, isLoading: priorityLoading, isError: priorityError, refetch: refetchHigh } = useTickets({ priority: 'HIGH' })
  const { data: urgentTickets, isLoading: urgentLoading, isError: urgentError, refetch: refetchUrgent } = useTickets({ priority: 'URGENT' })
  const { data: liveChatsData, isLoading: chatsLoading, isError: chatsError } = useChats()
  
  // Data Mapping
  const totalResponses = aiMetrics?.data?.totalResponses || 0
  const escalationRate = aiMetrics?.data?.escalationRate || 0
  const openTicketsCount = ticketsData?.meta?.total || 0
  const activeConversationsCount = liveChatsData?.meta?.total ?? (liveChatsData?.data?.length || 0)
  const attentionTickets = [...(urgentTickets?.data || []), ...(highPriorityTickets?.data || [])]
    .filter((ticket, index, tickets) => tickets.findIndex((candidate) => candidate.id === ticket.id) === index)
    .filter((ticket) => ticket.status !== 'RESOLVED' && ticket.status !== 'CLOSED')
    .sort((a, b) => {
      const priorityRank: Record<TicketType['priority'], number> = { URGENT: 0, HIGH: 1, MEDIUM: 2, LOW: 3 }
      return priorityRank[a.priority] - priorityRank[b.priority] || new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    })

  return (
    <div className="flex flex-col gap-8 p-4 md:p-6 w-full max-w-[1200px] mx-auto">
      {/* Welcome Section */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-foreground-subtle">Support overview · {today}</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-foreground">{greeting}</h1>
          <p className="text-sm text-foreground-muted mt-1">Here’s what needs your team’s attention.</p>
        </div>
        <Button variant="outline" className="min-h-10" onClick={() => router.push('/chats')}>
          <MessageSquare className="mr-2 h-4 w-4" /> Open inbox
        </Button>
      </div>

      {/* Primary Metrics (System Pulse) */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <MetricCard 
          title="Open tickets"
          value={ticketsLoading ? "—" : ticketsError ? "Unavailable" : openTicketsCount}
          icon={Ticket} 
        />
        <MetricCard 
          title="Active conversations"
          value={chatsLoading ? "—" : chatsError ? "Unavailable" : activeConversationsCount}
          icon={MessageSquare}
        />
        <MetricCard 
          title="AI escalation rate"
          value={aiLoading ? "—" : aiError ? "Unavailable" : `${escalationRate.toFixed(1)}%`}
          icon={Activity}
        />
      </div>

      {/* Two Column Layout for Main Content */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Left Column: Priority Queue */}
        <Card className="self-start min-w-0">
          <CardHeader className="flex flex-row items-center justify-between gap-3">
            <div className="min-w-0">
              <CardTitle>Priority Queue</CardTitle>
              <CardDescription>Items requiring immediate attention</CardDescription>
            </div>
            <Button variant="ghost" size="sm" className="text-primary -mr-3 shrink-0" onClick={() => router.push('/tickets')}>
              View all <ChevronRight className="ml-1 h-4 w-4" />
            </Button>
          </CardHeader>
          <CardContent className="p-0">
            {(priorityLoading || urgentLoading) ? (
              <div className="space-y-3 p-5" role="status" aria-label="Loading priority tickets">
                <div className="h-10 animate-pulse rounded bg-background-subtle" />
                <div className="h-10 animate-pulse rounded bg-background-subtle" />
                <span className="sr-only">Loading priority tickets</span>
              </div>
            ) : priorityError || urgentError ? (
              <div className="flex flex-col items-start gap-3 p-5 text-sm text-foreground-muted" role="alert">
                <p>Priority tickets couldn’t be loaded. Check your connection and try again.</p>
                <Button variant="outline" size="sm" onClick={() => { void refetchHigh(); void refetchUrgent() }}>Try again</Button>
              </div>
            ) : attentionTickets.length === 0 ? (
              <EmptyState 
                icon={Ticket} 
                title="No urgent tickets"
                description="There are no high or urgent tickets in the current queue."
              />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Priority</TableHead>
                    <TableHead>Ticket</TableHead>
                    <TableHead>Subject</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {attentionTickets.slice(0, 5).map((t: TicketType) => (
                    <TableRow key={t.id} className="hover:bg-muted/50 transition-colors group">
                      <TableCell><Badge variant="destructive">{t.priority === 'URGENT' ? 'Urgent' : 'High'}</Badge></TableCell>
                      <TableCell className="font-medium text-xs">{t.ticketNumber}</TableCell>
                      <TableCell className="max-w-[200px] truncate text-sm">{t.subject}</TableCell>
                      <TableCell className="text-right">
                        <Button variant="outline" size="sm" className="min-h-[40px] md:min-h-0 md:h-8" onClick={() => router.push(`/tickets/${t.id}`)}>Open</Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Right Column: AI Analytics & Recent Activity */}
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle>AI Operations</CardTitle>
              <CardDescription>AI performance over the last 30 days</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-md bg-surface-raised border border-border">
                      <BrainCircuit className="h-5 w-5 text-foreground-muted" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">Total Responses</p>
                      <p className="text-xs text-foreground-muted">AI replies sent to customers</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-semibold tabular-nums">{aiLoading ? "—" : aiError ? "—" : totalResponses}</p>
                  </div>
                </div>
                
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-md bg-surface-raised border border-border">
                      <Activity className="h-5 w-5 text-foreground-muted" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">Escalation Rate</p>
                      <p className="text-xs text-foreground-muted">Handed off to humans</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-semibold tabular-nums">{aiLoading ? "—" : aiError ? "—" : `${escalationRate.toFixed(1)}%`}</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="flex-1">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle>Active Chats</CardTitle>
            </CardHeader>
            <CardContent>
              {(!liveChatsData?.data || liveChatsData.data.length === 0) ? (
                <EmptyState 
                  icon={MessageSquare} 
                  title="No Active Chats" 
                  description="All quiet on the support front." 
                  className="min-h-[150px]"
                />
              ) : (
                <div className="space-y-4 mt-2">
                  {liveChatsData.data.slice(0, 3).map((chat: any) => (
                    <div key={chat.id} className="flex items-center justify-between border-b border-border-subtle pb-3 last:border-0 last:pb-0">
                      <div className="flex flex-col">
                        <span className="text-sm font-medium">{chat.customer?.displayName || 'Unknown Customer'}</span>
                        <span className="text-xs text-foreground-subtle flex items-center mt-0.5">
                          {String(chat.status || 'Active').replaceAll('_', ' ').toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase())}
                        </span>
                      </div>
                      <Button variant="ghost" size="sm" className="min-h-10 text-primary" onClick={() => router.push(`/chats?chatId=${encodeURIComponent(chat.id)}`)}>Resume</Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
      
      <div className="mt-2">
        <Card className="bg-surface border-border-subtle shadow-none">
          <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-sm font-semibold text-foreground">Need a deeper view?</h3>
              <p className="mt-1 text-sm text-foreground-muted">Explore AI volume, confidence, and escalation trends in analytics.</p>
            </div>
            <Button variant="outline" className="min-h-10 shrink-0" onClick={() => router.push('/analytics')}>
              View analytics <ChevronRight className="ml-1 h-4 w-4" />
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
