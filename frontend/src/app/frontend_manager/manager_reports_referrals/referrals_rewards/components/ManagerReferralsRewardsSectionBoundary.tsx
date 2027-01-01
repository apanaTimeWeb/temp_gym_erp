// RESPONSIBILITY: Isolates unexpected render errors inside referrals_rewards sections with accessible recovery UI.
'use client';

import { Component, type ErrorInfo, type ReactNode } from 'react';
import { RefreshCw } from 'lucide-react';

import { logger } from '@/lib/logger';

export interface ManagerReferralsRewardsSectionBoundaryProps {
  readonly children: ReactNode;
  readonly title: string;
  readonly message: string;
  readonly retryLabel: string;
  readonly onRetry?: () => void;
}

interface ManagerReferralsRewardsSectionBoundaryState {
  readonly hasError: boolean;
}

/** Module-local React ErrorBoundary for referrals_rewards KPIs and table sections. */
export class ManagerReferralsRewardsSectionBoundary extends Component<
  ManagerReferralsRewardsSectionBoundaryProps,
  ManagerReferralsRewardsSectionBoundaryState
> {
  state: ManagerReferralsRewardsSectionBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ManagerReferralsRewardsSectionBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    logger.error('Referrals rewards section render error', {
      module: 'manager_reports_referrals/referrals_rewards',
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
          data-testid="manager_referrals-section-boundary-error"
          className="rounded-2xl border border-danger bg-danger-bg p-6"
        >
          <p className="text-sm font-semibold text-danger-text">{this.props.title}</p>
          <p className="mt-1 text-sm text-text-secondary">{this.props.message}</p>
          <button
            type="button"
            data-testid="manager_referrals-section-boundary-retry"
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
