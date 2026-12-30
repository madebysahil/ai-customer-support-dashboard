import React from "react"
import { cn } from "@/lib/utils"

export interface KovaLogoProps {
  size?: number
  className?: string
  withText?: boolean
  textClassName?: string
}

export function KovaLogo({
  size = 28,
  className,
  withText = false,
  textClassName,
}: KovaLogoProps) {
  return (
    <div className={cn("inline-flex items-center gap-2.5", className)}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="Kova Logo"
        className="shrink-0"
      >
        <path d="M8 5v22" stroke="hsl(var(--primary))" strokeWidth="5" strokeLinecap="round" />
        <path d="m11.5 15.5 12-10.5" stroke="hsl(var(--primary))" strokeWidth="5" strokeLinecap="round" />
        <path d="m11.5 15.5 12 11" stroke="hsl(var(--primary-hover))" strokeWidth="5" strokeLinecap="round" />
      </svg>

      {withText && (
        <span
          className={cn(
            "text-base font-semibold tracking-tight text-foreground",
            textClassName
          )}
        >
          Kova
        </span>
      )}
    </div>
  )
}

export default KovaLogo
