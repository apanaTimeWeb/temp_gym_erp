// RESPONSIBILITY: Isolates unexpected runtime render failures inside payroll_and_ledger tabs without crashing the route shell.
'use client';

import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';

import { logger } from '@/lib/logger';

export interface ManagerPayrollAndLedgerSectionBoundaryProps {
  children: ReactNode;
  title: string;
  message: string;
  retryLabel: string;
  resetKey?: string;
}

interface BoundaryState {
  hasError: boolean;
}

/**
 * @description Section-level React ErrorBoundary scoped to payroll_and_ledger view panels.
 * @dependencies Logs via @/lib/logger; renders semantic design-token fallback UI.
 * @edge-case Auto-resets when resetKey (active tab) changes.
 */
export class ManagerPayrollAndLedgerSectionBoundary extends Component<ManagerPayrollAndLedgerSectionBoundaryProps, BoundaryState> {
  public override state: BoundaryState = { hasError: false };

  public static getDerivedStateFromError(): BoundaryState {
    return { hasError: true };
  }

  public override componentDidCatch(error: Error, info: ErrorInfo): void {
    logger.error('Manager payroll & ledger section render error', {
      module: 'manager_staff_hr/payroll_and_ledger',
      errorName: error.name,
      hasComponentStack: Boolean(info.componentStack),
      timestamp: new Date().toISOString(),
    });
  }

  public override componentDidUpdate(prevProps: ManagerPayrollAndLedgerSectionBoundaryProps): void {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false });
    }
  }

  private handleReset = (): void => {
    this.setState({ hasError: false });
  };

  public override render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div
        role="alert"
        aria-live="assertive"
        data-testid="manager_hr-payroll-section-error-boundary"
        className="rounded-2xl border border-danger bg-danger-bg p-6 text-center space-y-3"
      >
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-card text-danger-text">
          <AlertTriangle size={18} strokeWidth={2} aria-hidden="true" />
        </div>
        <h3 className="text-base font-bold text-text-primary">{this.props.title}</h3>
        <p className="text-sm text-text-secondary">{this.props.message}</p>
        <button
          type="button"
          onClick={this.handleReset}
          data-testid="manager_hr-payroll-section-error-retry"
          className="min-h-11 min-w-28 rounded-xl bg-primary px-5 py-2 text-sm font-semibold text-on-primary hover:bg-primary-hover cursor-pointer motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          {this.props.retryLabel}
        </button>
      </div>
    );
  }
}
