import { Component } from "react";
import type { ErrorInfo, ReactNode } from "react";
import { AlertTriangle } from "lucide-react";
import { Button, EmptyState } from "@/components/ui";

interface State {
  error: Error | null;
}

/** Route-level guard: one broken page must not blank the whole app. */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  override state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    // ponytail: console only; forward to a logging endpoint when one exists
    console.error(error, info.componentStack);
  }

  override render() {
    const { error } = this.state;
    if (error == null) return this.props.children;
    return (
      <EmptyState
        icon={AlertTriangle}
        title="Something went wrong"
        hint={`Error digest: ${error.message}`}
        action={<Button onClick={() => window.location.reload()}>Reload</Button>}
      />
    );
  }
}
