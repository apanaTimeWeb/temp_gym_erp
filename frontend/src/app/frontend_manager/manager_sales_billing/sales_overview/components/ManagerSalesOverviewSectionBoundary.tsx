// RESPONSIBILITY: Section-level ErrorBoundary protecting sales_overview tab panels with accessible retry recovery.
'use client';

import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';

import { logger } from '@/lib/logger';

export interface ManagerSalesOverviewSectionBoundaryProps {
  readonly children: ReactNode;
  readonly title: string;
  readonly description: string;
  readonly retryLabel: string;
  readonly sectionName: string;
  readonly onRetry?: () => void;
}

interface ManagerSalesOverviewSectionBoundaryState {
  hasError: boolean;
}

/**
 * @description Catches unexpected render errors inside sales_overview tab panels and logs non-PII telemetry.
 * @dependencies React class ErrorBoundary and approved `@/lib/logger`.
 * @edge-case Resetting clears local error state and optionally triggers caller reload.
 */
export class ManagerSalesOverviewSectionBoundary extends Component<
  ManagerSalesOverviewSectionBoundaryProps,
  ManagerSalesOverviewSectionBoundaryState
> {
  public override state: ManagerSalesOverviewSectionBoundaryState = {
    hasError: false,
  };

  public static getDerivedStateFromError(): ManagerSalesOverviewSectionBoundaryState {
    return { hasError: true };
  }

  public override componentDidCatch(error: Error, info: ErrorInfo): void {
    logger.error('Manager sales_overview section render error', {
      module: 'manager/sales_overview',
      section: this.props.sectionName,
      errorName: error.name,
      hasComponentStack: Boolean(info.componentStack),
      timestamp: new Date().toISOString(),
    });
  }

  private readonly handleRetry = (): void => {
    this.setState({ hasError: false });
    this.props.onRetry?.();
  };

  public override render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }
    return (
      <div
        role="alert"
        aria-live="assertive"
        data-testid={`manager_sales_overview-section-error-${this.props.sectionName}`}
        className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-danger bg-danger-bg px-6 py-10 text-center"
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-card text-danger-text border border-danger">
          <AlertTriangle size={18} strokeWidth={2} aria-hidden="true" />
        </div>
        <h2 className="text-section-title font-bold text-text-primary">{this.props.title}</h2>
        <p className="max-w-md text-sm text-text-secondary">{this.props.description}</p>
        <button
          type="button"
          onClick={this.handleRetry}
          className="min-h-11 min-w-32 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary hover:bg-primary-hover motion-safe:transition-colors motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page cursor-pointer"
        >
          {this.props.retryLabel}
        </button>
      </div>
    );
  }
}
