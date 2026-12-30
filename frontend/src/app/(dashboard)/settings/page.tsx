"use client"

import { useState } from 'react'
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Shield, Bell, Palette, Sparkles, Building, Settings as SettingsIcon, Loader2, Save, Sun, Moon, Monitor } from "lucide-react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { api } from "@/lib/api"
import { useAuth } from "@/contexts/AuthContext"
import { useTheme } from "next-themes"
import { toast } from "@/components/ui/toaster"

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState("general")
  const { user } = useAuth()
  const { theme, setTheme } = useTheme()
  const queryClient = useQueryClient()
  
  const [localSettings, setLocalSettings] = useState<Record<string, any>>({})

  const { isLoading, isError, refetch } = useQuery({
    queryKey: ['settings'],
    queryFn: async () => {
      const res = await api.get('/settings');
      const data = (await res.json()).data || {};
      setLocalSettings(data);
      return data;
    }
  });

  const updateMutation = useMutation({
    mutationFn: async ({ key, value }: { key: string, value: any }) => {
      await api.patch(`/settings/${key}`, { value });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settings'] })
      toast({ title: "Setting saved", description: "Your workspace setting has been updated.", variant: "success" })
    },
    onError: () => toast({ title: "Could not save setting", description: "Check your connection and try again.", variant: "destructive" }),
  })

  const handleSave = (key: string, value: any) => {
    const savedValue = key === 'ai.confidence_threshold' ? Number(value) / 100 : value
    updateMutation.mutate({ key, value: savedValue })
  }

  const handleLocalChange = (key: string, value: any) => {
    setLocalSettings(prev => ({ ...prev, [key]: value }))
  }

  if (isLoading) {
    return <div role="status" className="flex min-h-[50vh] flex-1 items-center justify-center gap-3 text-sm text-foreground-muted"><Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />Loading settings…</div>;
  }

  if (isError) {
    return <div role="alert" className="flex min-h-[50vh] flex-col items-center justify-center gap-3 p-6 text-center"><p className="text-sm text-foreground-muted">Settings couldn’t be loaded. Check your connection and try again.</p><Button variant="outline" onClick={() => { void refetch() }}>Try again</Button></div>;
  }

  const isAdmin = user?.role === 'ADMINISTRATOR'
  const storedConfidenceThreshold = Number(localSettings['ai.confidence_threshold'])
  const confidenceThresholdPercent = Number.isFinite(storedConfidenceThreshold)
    ? Math.round(storedConfidenceThreshold <= 1 ? storedConfidenceThreshold * 100 : storedConfidenceThreshold)
    : 60

  return (
    <div className="flex flex-col gap-8 max-w-[1200px] w-full mx-auto p-4 md:p-6">
      <div>
        <h1 className="text-xl font-semibold text-foreground">Settings</h1>
        <p className="text-sm text-foreground-muted mt-1">Manage your account settings and preferences.</p>
      </div>

      <div className="flex flex-col md:flex-row gap-8 items-start">
        <Tabs value={activeTab} onValueChange={setActiveTab} orientation="vertical" className="w-full flex flex-col md:flex-row gap-8">
          <TabsList className="flex flex-row justify-start overflow-x-auto no-scrollbar w-full gap-1 pb-1 h-auto bg-transparent p-0 shrink-0 md:flex-col md:overflow-visible md:w-56 md:gap-0 md:space-y-1 md:pb-0">
            <TabsTrigger value="general" className="shrink-0 w-auto md:w-full min-h-[36px] md:min-h-0 justify-start px-3 py-2 text-sm text-left whitespace-nowrap font-normal data-[state=active]:bg-surface data-[state=active]:font-medium data-[state=active]:text-foreground text-foreground-muted hover:text-foreground rounded-md transition-colors"><SettingsIcon className="mr-2 h-4 w-4 shrink-0" />General</TabsTrigger>
            <TabsTrigger value="appearance" className="shrink-0 w-auto md:w-full min-h-[36px] md:min-h-0 justify-start px-3 py-2 text-sm text-left whitespace-nowrap font-normal data-[state=active]:bg-surface data-[state=active]:font-medium data-[state=active]:text-foreground text-foreground-muted hover:text-foreground rounded-md transition-colors"><Palette className="mr-2 h-4 w-4 shrink-0" />Appearance</TabsTrigger>
            <TabsTrigger value="notifications" className="shrink-0 w-auto md:w-full min-h-[36px] md:min-h-0 justify-start px-3 py-2 text-sm text-left whitespace-nowrap font-normal data-[state=active]:bg-surface data-[state=active]:font-medium data-[state=active]:text-foreground text-foreground-muted hover:text-foreground rounded-md transition-colors"><Bell className="mr-2 h-4 w-4 shrink-0" />Notifications</TabsTrigger>
            <TabsTrigger value="ai" className="shrink-0 w-auto md:w-full min-h-[36px] md:min-h-0 justify-start px-3 py-2 text-sm text-left whitespace-nowrap font-normal data-[state=active]:bg-surface data-[state=active]:font-medium data-[state=active]:text-foreground text-foreground-muted hover:text-foreground rounded-md transition-colors"><Sparkles className="mr-2 h-4 w-4 shrink-0" />AI Preferences</TabsTrigger>
            <TabsTrigger value="security" className="shrink-0 w-auto md:w-full min-h-[36px] md:min-h-0 justify-start px-3 py-2 text-sm text-left whitespace-nowrap font-normal data-[state=active]:bg-surface data-[state=active]:font-medium data-[state=active]:text-foreground text-foreground-muted hover:text-foreground rounded-md transition-colors"><Shield className="mr-2 h-4 w-4 shrink-0" />Security</TabsTrigger>
            <TabsTrigger value="workspace" className="shrink-0 w-auto md:w-full min-h-[36px] md:min-h-0 justify-start px-3 py-2 text-sm text-left whitespace-nowrap font-normal data-[state=active]:bg-surface data-[state=active]:font-medium data-[state=active]:text-foreground text-foreground-muted hover:text-foreground rounded-md transition-colors"><Building className="mr-2 h-4 w-4 shrink-0" />Workspace</TabsTrigger>
          </TabsList>

          <div className="flex-1 w-full max-w-3xl">
            <TabsContent value="general" className="mt-0">
              <div className="flex flex-col gap-6">
                <div><h2 className="text-lg font-semibold text-foreground">Platform Configuration</h2></div>
                <div className="bg-surface border border-border-subtle rounded-md p-6 space-y-6">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-foreground">Default Timezone</label>
                    <div className="flex gap-2">
                      <Input 
                        value={localSettings['general.timezone'] || "UTC (Coordinated Universal Time)"} 
                        onChange={(e) => handleLocalChange('general.timezone', e.target.value)}
                        readOnly={!isAdmin}
                        className="max-w-md" 
                      />
                      {isAdmin && <Button variant="outline" size="icon" className="shrink-0 h-10 w-10" aria-label="Save default timezone" onClick={() => handleSave('general.timezone', localSettings['general.timezone'])} disabled={updateMutation.isPending}><Save className="h-4 w-4" /></Button>}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-foreground">Language</label>
                    <div className="flex gap-2">
                      <Input 
                        value={localSettings['general.language'] || "English (US)"} 
                        onChange={(e) => handleLocalChange('general.language', e.target.value)}
                        readOnly={!isAdmin}
                        className="max-w-md" 
                      />
                      {isAdmin && <Button variant="outline" size="icon" className="shrink-0 h-10 w-10" aria-label="Save language" onClick={() => handleSave('general.language', localSettings['general.language'])} disabled={updateMutation.isPending}><Save className="h-4 w-4" /></Button>}
                    </div>
                  </div>
                </div>
              </div>
            </TabsContent>
            
            <TabsContent value="appearance" className="mt-0">
              <div className="flex flex-col gap-6">
                <div>
                  <h2 className="text-lg font-semibold text-foreground">Appearance</h2>
                  <p className="text-sm text-foreground-muted">Customize how Kova looks on your device.</p>
                </div>
                <div className="bg-surface border border-border-subtle rounded-md p-6 space-y-6">
                  <div className="space-y-3">
                    <label className="text-sm font-medium text-foreground">Interface Theme</label>
                    <div className="grid grid-cols-3 gap-3 max-w-md">
                      {[
                        { id: "light", label: "Light", icon: Sun },
                        { id: "dark", label: "Dark", icon: Moon },
                        { id: "system", label: "System", icon: Monitor },
                      ].map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setTheme(item.id)}
                          className={`flex flex-col items-center gap-2 p-3 rounded-md border text-sm font-medium transition-all ${
                            theme === item.id
                              ? "border-primary bg-primary/5 text-primary shadow-sm ring-1 ring-primary"
                              : "border-border-subtle bg-background hover:bg-background-subtle text-foreground-muted"
                          }`}
                        >
                          <item.icon className="h-5 w-5" />
                          <span>{item.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="border-t border-border-subtle pt-6 space-y-3">
                    <label className="text-sm font-medium text-foreground">Motion & Accessibility</label>
                    <div className="flex items-center justify-between p-3 rounded-md border border-border-subtle bg-background">
                      <div>
                        <p className="text-sm font-medium text-foreground">Reduced Motion</p>
                        <p className="text-xs text-foreground-muted">Honors your system accessibility setting for smooth micro-animations.</p>
                      </div>
                      <span className="text-xs font-semibold px-2 py-1 rounded bg-background-subtle border border-border-subtle text-foreground-muted">System Default</span>
                    </div>
                  </div>
                </div>
              </div>
            </TabsContent>
            
            <TabsContent value="ai" className="mt-0">
              <div className="flex flex-col gap-6">
                <div><h2 className="text-lg font-semibold text-foreground">AI Preferences</h2></div>
                <div className="bg-surface border border-border-subtle rounded-md p-6 space-y-6">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-foreground">Confidence Threshold (%)</label>
                    <div className="flex gap-2">
                      <Input 
                        value={confidenceThresholdPercent}
                        type="number" 
                        min={0}
                        max={100}
                        step={1}
                        onChange={(e) => handleLocalChange('ai.confidence_threshold', e.target.value === '' ? '' : Number(e.target.value))}
                        readOnly={!isAdmin}
                        className="max-w-xs" 
                      />
                      {isAdmin && <Button variant="outline" size="icon" className="shrink-0 h-10 w-10" aria-label="Save AI confidence threshold" onClick={() => handleSave('ai.confidence_threshold', localSettings['ai.confidence_threshold'] ?? confidenceThresholdPercent)} disabled={updateMutation.isPending}><Save className="h-4 w-4" /></Button>}
                    </div>
                    <p className="text-xs text-foreground-subtle">If AI confidence is below this threshold, it will escalate to a human agent.</p>
                  </div>
                </div>
              </div>
            </TabsContent>
            
            <TabsContent value="notifications" className="mt-0">
              <div className="flex flex-col gap-6">
                <div>
                  <h2 className="text-lg font-semibold text-foreground">Notifications</h2>
                  <p className="text-sm text-foreground-muted">Configure alert channels and event thresholds.</p>
                </div>
                <div className="bg-surface border border-border-subtle rounded-md p-6 space-y-6">
                  <div className="space-y-4">
                    <h3 className="text-sm font-semibold uppercase tracking-wider text-[11px] text-foreground-muted">Delivery channels</h3>
                    {[
                      { title: "In-app alerts", desc: "Unread counts and notifications in Kova.", status: "Available", enabled: true },
                      { title: "Email digests", desc: "Email delivery is not configured for this workspace.", status: "Unavailable", enabled: false },
                      { title: "Desktop push", desc: "Browser push delivery is not configured for this workspace.", status: "Unavailable", enabled: false },
                    ].map((item) => (
                      <div key={item.title} className="flex items-center justify-between gap-4 border-b border-border-subtle py-3 last:border-0">
                        <div>
                          <p className="text-sm font-medium text-foreground">{item.title}</p>
                          <p className="text-xs text-foreground-muted">{item.desc}</p>
                        </div>
                        <span className={`shrink-0 rounded border px-2 py-1 text-[11px] font-medium ${item.enabled ? "border-success/20 bg-success/10 text-success" : "border-border-subtle bg-background-subtle text-foreground-muted"}`}>
                          {item.status}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="border-t border-border-subtle pt-6">
                    <h3 className="text-sm font-semibold text-foreground">Event preferences</h3>
                    <p className="mt-1 text-sm text-foreground-muted">Per-event notification controls aren’t available yet. Support alerts are delivered in the in-app inbox.</p>
                  </div>
                </div>
              </div>
            </TabsContent>
            
            <TabsContent value="security" className="mt-0">
              <div className="flex flex-col gap-6">
                <div>
                  <h2 className="text-lg font-semibold text-foreground">Security & Access</h2>
                  <p className="text-sm text-foreground-muted">Review the security details currently available for your account.</p>
                </div>
                <div className="bg-surface border border-border-subtle rounded-md p-6">
                  <div className="divide-y divide-border-subtle">
                    <div className="flex flex-col gap-1 pb-5 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
                      <div>
                        <h3 className="text-sm font-medium text-foreground">Signed-in account</h3>
                        <p className="mt-1 text-sm text-foreground-muted">{user?.email || "Account email unavailable"}</p>
                      </div>
                      <span className="text-xs font-medium text-foreground-muted">{user?.role?.replaceAll("_", " ") || "Role unavailable"}</span>
                    </div>
                    <div className="flex flex-col gap-1 py-5 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
                      <div>
                        <h3 className="text-sm font-medium text-foreground">Two-factor authentication</h3>
                        <p className="mt-1 text-sm text-foreground-muted">Multi-factor setup is not available in this app yet.</p>
                      </div>
                      <span className="text-xs font-medium text-foreground-muted">Unavailable</span>
                    </div>
                    <div className="flex flex-col gap-1 py-5 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
                      <div>
                        <h3 className="text-sm font-medium text-foreground">Session management</h3>
                        <p className="mt-1 text-sm text-foreground-muted">You can sign out from your account menu. Viewing or revoking other sessions is not available yet.</p>
                      </div>
                    </div>
                    <div className="flex flex-col gap-1 pt-5">
                      <h3 className="text-sm font-medium text-foreground">Password changes</h3>
                      <p className="mt-1 text-sm text-foreground-muted">Password reset is not available in the app yet.</p>
                    </div>
                  </div>
                </div>
              </div>
            </TabsContent>
            
            <TabsContent value="workspace" className="mt-0">
              <div className="flex flex-col gap-6">
                <div>
                  <h2 className="text-lg font-semibold text-foreground">Workspace Settings</h2>
                  <p className="text-sm text-foreground-muted">Overview of your team organization and ecosystem integrations.</p>
                </div>
                <div className="bg-surface border border-border-subtle rounded-md p-6">
                  <div className="divide-y divide-border-subtle">
                    <div className="pb-5">
                      <h3 className="text-sm font-medium text-foreground">Workspace profile</h3>
                      <p className="mt-1 text-sm text-foreground-muted">Organization name and plan details haven’t been configured for this workspace.</p>
                    </div>
                    <div className="py-5">
                      <h3 className="text-sm font-medium text-foreground">Team capacity</h3>
                      <p className="mt-1 text-sm text-foreground-muted">Seat usage is not available because team capacity data is not configured.</p>
                    </div>
                    <div className="pt-5">
                      <h3 className="text-sm font-medium text-foreground">Integrations</h3>
                      <p className="mt-1 text-sm text-foreground-muted">No integration connections are configured for this workspace.</p>
                    </div>
                  </div>
                </div>
              </div>
            </TabsContent>
          </div>
        </Tabs>
      </div>
    </div>
  )
}
