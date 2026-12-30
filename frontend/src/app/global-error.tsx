"use client"

import { useEffect } from "react"
import { AlertTriangle, RefreshCw } from "lucide-react"

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error("Critical Application Error caught by GlobalError:", error)
  }, [error])

  return (
    <html lang="en">
      <body className="min-h-screen bg-background text-foreground flex items-center justify-center p-6 font-sans antialiased">
        <div className="max-w-md w-full p-8 rounded-lg border border-border-subtle bg-surface shadow-lg flex flex-col items-center text-center">
          <div className="h-12 w-12 rounded-full bg-destructive/10 text-destructive flex items-center justify-center mb-4">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-foreground">Application Crashed</h1>
          <p className="text-sm text-foreground-muted mt-2 mb-6">
            A fatal error occurred in the core application shell. You can try recovering or reloading the dashboard.
          </p>
          {error.digest && (
            <p className="text-[11px] font-mono bg-background-subtle p-2 rounded border border-border-subtle text-foreground-subtle mb-6 break-all">
              Error Digest: {error.digest}
            </p>
          )}
          <div className="flex gap-3 w-full">
            <button
              onClick={() => reset()}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
            >
              <RefreshCw className="h-4 w-4" />
              Try Recovery
            </button>
            <button
              onClick={() => window.location.reload()}
              className="flex-1 inline-flex items-center justify-center px-4 py-2 text-sm font-medium rounded-md border border-border-subtle bg-background hover:bg-background-subtle transition-colors"
            >
              Reload App
            </button>
          </div>
        </div>
      </body>
    </html>
  )
}
