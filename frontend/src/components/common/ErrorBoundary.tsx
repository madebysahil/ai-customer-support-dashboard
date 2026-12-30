"use client"

import React, { Component, ErrorInfo, ReactNode } from "react"
import { AlertCircle, RotateCcw } from "lucide-react"
import { Button } from "@/components/ui/button"

interface Props {
  children: ReactNode
  fallback?: ReactNode
  title?: string
  description?: string
  onReset?: () => void
}

interface State {
  hasError: boolean
  error: Error | null
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  }

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("ErrorBoundary caught an unhandled component error:", error, errorInfo)
  }

  public handleReset = () => {
    this.props.onReset?.()
    this.setState({ hasError: false, error: null })
  }

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback
      }

      return (
        <div className="p-6 rounded-md border border-border-subtle bg-surface flex flex-col items-center justify-center text-center gap-3">
          <div className="h-10 w-10 rounded-full bg-destructive/10 text-destructive flex items-center justify-center">
            <AlertCircle className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              {this.props.title || "Component Rendering Failed"}
            </h3>
            <p className="text-xs text-foreground-muted mt-1 max-w-sm">
              {this.props.description || (this.state.error?.message || "An unexpected error occurred while displaying this section.")}
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={this.handleReset} className="mt-2 text-xs">
            <RotateCcw className="h-3 w-3 mr-1.5" />
            Retry
          </Button>
        </div>
      )
    }

    return this.props.children
  }
}
