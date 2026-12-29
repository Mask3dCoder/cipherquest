import React from 'react'
import { Button } from '@/components/ui/button'

interface State {
  hasError: boolean
  message: string
}

export class RouteErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  state: State = { hasError: false, message: '' }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'An unexpected rendering error occurred.',
    }
  }

  componentDidCatch(): void {
    // Keep error handling silent to avoid leaking sensitive lab content to console.
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="flex flex-col items-start gap-3 border-l-2 border-destructive px-4 py-3 text-[13px]"
        >
          <p className="font-medium text-foreground">Unable to load this view</p>
          <p className="max-w-md text-muted-foreground">{this.state.message}</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => window.location.reload()}
          >
            Reload application
          </Button>
        </div>
      )
    }
    return this.props.children
  }
}
