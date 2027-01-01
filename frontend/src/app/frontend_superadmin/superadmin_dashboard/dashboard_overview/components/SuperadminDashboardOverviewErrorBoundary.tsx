'use client';
// RESPONSIBILITY: Feature-local recoverable render error boundary for dashboard_overview with sanitized telemetry.
import { Component } from 'react';

import { useTranslations } from 'next-intl';

import { logger } from '@/lib/logger';

import type { ErrorInfo, ReactNode } from 'react';

type BoundaryProps = { children: ReactNode; variant?: 'default' | 'inline'; testId?: string };
type LocalizedBoundaryProps = BoundaryProps & { title: string; retry: string };
type BoundaryState = { failed: boolean };

class SuperadminDashboardOverviewErrorBoundaryInternal extends Component<LocalizedBoundaryProps, BoundaryState> {
  state: BoundaryState = { failed: false };
  static getDerivedStateFromError(): BoundaryState { return { failed: true }; }
  componentDidCatch(error: Error, info: ErrorInfo): void {
    const componentStackDepth = info.componentStack
      ? info.componentStack.split('\n').filter((line) => line.trim().length > 0).length
      : 0;
    logger.error('Superadmin dashboard error boundary caught render error', {
      name: error.name,
      componentStackDepth,
    });
  }
  handleRetry = (): void => { this.setState({ failed: false }); };
  render() {
    if (!this.state.failed) return this.props.children;
    const headingId = `${this.props.testId ?? 'dashboard_overview-render-error'}-title`;
    return (
      <section
        role="alert"
        aria-labelledby={headingId}
        data-testid={this.props.testId ?? 'dashboard_overview-render-error'}
        className={this.props.variant === 'inline' ? 'rounded-xl border border-border bg-card p-6 text-center shadow-card break-words' : 'min-h-64 rounded-xl border border-border bg-card p-8 text-center shadow-card break-words'}
      >
        <h2 id={headingId} className="text-base font-semibold text-text-primary">{this.props.title}</h2>
        <button
          type="button"
          onClick={this.handleRetry}
          className="mt-4 inline-flex min-h-11 min-w-11 max-w-full items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-semibold text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card motion-safe:transition-all motion-safe:duration-base motion-safe:active:scale-95 cursor-pointer"
        >
          {this.props.retry}
        </button>
      </section>
    );
  }
}

export function SuperadminDashboardOverviewErrorBoundary({ children, variant = 'default', testId }: BoundaryProps) {
  const t = useTranslations('superadmin_dashboard');
  return <SuperadminDashboardOverviewErrorBoundaryInternal variant={variant} testId={testId} title={t('ui.boundary_title')} retry={t('ui.boundary_retry')}>{children}</SuperadminDashboardOverviewErrorBoundaryInternal>;
}
