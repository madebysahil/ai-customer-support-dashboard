"use client"

import { useAuth } from "@/contexts/AuthContext"
import { useRouter, usePathname } from "next/navigation"
import { useEffect, useState } from "react"
import { Loader2 } from "lucide-react"
import { KovaLogo } from "@/components/ui/KovaLogo"

export function RequireAuth({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth()
  const router = useRouter()
  const pathname = usePathname()
  const [isReady, setIsReady] = useState(false)

  useEffect(() => {
    if (!isLoading) {
      if (!isAuthenticated && pathname !== '/login') {
        router.replace('/login')
      } else {
        setIsReady(true)
      }
    }
  }, [isLoading, isAuthenticated, pathname, router])

  // Optional: Prevent caching of authenticated pages in bfcache when navigating back from logout
  useEffect(() => {
    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted && !isAuthenticated) {
        window.location.reload()
      }
    }
    window.addEventListener('pageshow', handlePageShow)
    return () => window.removeEventListener('pageshow', handlePageShow)
  }, [isAuthenticated])

  if (isLoading || !isReady) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-background px-6">
        <div role="status" aria-live="polite" className="flex max-w-sm flex-col items-center text-center">
          <KovaLogo size={36} />
          <p className="mt-5 text-sm font-medium text-foreground">Checking your session</p>
          <p className="mt-1 text-sm text-foreground-muted">This usually takes just a moment.</p>
          <Loader2 className="mt-5 h-4 w-4 animate-spin text-foreground-subtle" aria-hidden="true" />
        </div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return null // Will redirect in useEffect
  }

  return <>{children}</>
}
