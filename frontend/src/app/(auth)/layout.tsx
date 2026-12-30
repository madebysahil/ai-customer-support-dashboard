import React from "react"
import { KovaLogo } from "@/components/ui/KovaLogo"

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background-subtle p-4">
      <div className="mb-7 flex items-center gap-2.5 text-center">
        <KovaLogo size={30} />
        <div className="text-left">
          <h1 className="text-base font-semibold tracking-tight text-foreground">Kova</h1>
          <p className="text-xs text-foreground-muted">Support workspace</p>
        </div>
      </div>

      <div className="w-full max-w-md">
        {children}
      </div>
    </div>
  )
}
