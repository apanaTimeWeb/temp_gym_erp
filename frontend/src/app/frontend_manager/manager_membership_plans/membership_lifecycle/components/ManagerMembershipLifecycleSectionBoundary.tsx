// RESPONSIBILITY: Isolates unexpected render errors inside membership_lifecycle sections with accessible recovery UI.
'use client';

import { Component, type ErrorInfo, type ReactNode } from 'react';
import { RefreshCw } from 'lucide-react';

import { logger } from '@/lib/logger';

export interface ManagerMembershipLifecycleSectionBoundaryProps {
  readonly children: ReactNode;
  readonly title: string;
  readonly message: string;
  readonly retryLabel: string;
  readonly onRetry?: () => void;
}

interface ManagerMembershipLifecycleSectionBoundaryState {
  readonly hasError: boolean;
}

/** Module-local React ErrorBoundary for the membership_lifecycle workspace. */
export class ManagerMembershipLifecycleSectionBoundary extends Component<
  ManagerMembershipLifecycleSectionBoundaryProps,
  ManagerMembershipLifecycleSectionBoundaryState
> {
  state: ManagerMembershipLifecycleSectionBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ManagerMembershipLifecycleSectionBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    logger.error('Membership lifecycle section render error', {
      module: 'manager_membership_plans/membership_lifecycle',
      errorName: error.name,
      hasComponentStack: Boolean(info.componentStack),
      timestamp: new Date().toISOString(),
    });
  }

  private readonly handleRetry = (): void => {
    this.setState({ hasError: false });
    this.props.onRetry?.();
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          aria-live="assertive"
          data-testid="manager_plans-section-boundary-error"
          className="rounded-2xl border border-danger bg-danger-bg p-6"
        >
          <p className="text-sm font-semibold text-danger-text">{this.props.title}</p>
          <p className="mt-1 text-sm text-text-secondary">{this.props.message}</p>
          <button
            type="button"
            data-testid="manager_plans-section-boundary-retry"
            onClick={this.handleRetry}
            className="mt-4 inline-flex min-h-11 min-w-32 cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary px-4 font-semibold text-on-primary hover:bg-primary-hover motion-safe:transition-colors motion-safe:transition-transform motion-safe:duration-base motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
          >
            <RefreshCw size={18} strokeWidth={2} aria-hidden="true" />
            {this.props.retryLabel}
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
