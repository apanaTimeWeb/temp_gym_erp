// RESPONSIBILITY: Feature-local recoverable render error boundary for system_ops_overview with sanitized telemetry.
'use client';
import { Component, useId } from 'react';

import { useTranslations } from 'next-intl';

import { logger } from '@/lib/logger';

import type { ErrorInfo, ReactNode } from 'react';

type BoundaryProps = { children: ReactNode; variant?: 'default' | 'inline'; testId?: string };
type LocalizedBoundaryProps = BoundaryProps & { title: string; retry: string; headingId: string };
type BoundaryState = { failed: boolean };

class SuperadminSystemOpsOverviewErrorBoundaryInternal extends Component<LocalizedBoundaryProps, BoundaryState> {
  state: BoundaryState = { failed: false };
  static getDerivedStateFromError(): BoundaryState { return { failed: true }; }
  componentDidCatch(error: Error, info: ErrorInfo): void {
    const componentStackDepth = info.componentStack
      ? info.componentStack.split('\n').filter((line) => line.trim().length > 0).length
      : 0;
    logger.error('Superadmin system ops overview boundary caught render error', {
      name: error.name,
      componentStackDepth,
    });
  }
  handleRetry = (): void => { this.setState({ failed: false }); };
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <section
        role="alert"
        aria-labelledby={this.props.headingId}
        data-testid={this.props.testId ?? 'system_ops_overview-render-error'}
        className={this.props.variant === 'inline' ? 'rounded-xl border border-border bg-card p-6 text-center' : 'min-h-64 rounded-xl border border-border bg-card p-8 text-center'}
      >
        <h2 id={this.props.headingId} className="text-base font-semibold text-text-primary">{this.props.title}</h2>
        <button type="button" onClick={this.handleRetry} className="mt-4 min-h-11 min-w-11 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors motion-safe:duration-base motion-safe:active:scale-95">{this.props.retry}</button>
      </section>
    );
  }
}

export function SuperadminSystemOpsOverviewErrorBoundary({ children, variant = 'default', testId }: BoundaryProps) {
  const t = useTranslations('superadmin_system_ops');
  const headingId = useId();
  return <SuperadminSystemOpsOverviewErrorBoundaryInternal variant={variant} testId={testId} headingId={headingId} title={t('ui.boundary_title')} retry={t('ui.boundary_retry')}>{children}</SuperadminSystemOpsOverviewErrorBoundaryInternal>;
}
