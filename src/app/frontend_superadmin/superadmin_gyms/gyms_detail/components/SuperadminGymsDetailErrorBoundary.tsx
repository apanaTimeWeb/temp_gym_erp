// RESPONSIBILITY: Feature-local recoverable render error boundary for gyms_detail.
'use client';

import { Component, useId } from 'react';

import { useTranslations } from 'next-intl';

import { logger } from '@/lib/logger';

import type { ErrorInfo, ReactNode } from 'react';

type BoundaryProps = { children: ReactNode; variant?: 'default' | 'inline'; testId?: string };
type LocalizedBoundaryProps = BoundaryProps & { headingId: string; title: string; retry: string };
type BoundaryState = { failed: boolean };

class SuperadminGymsDetailErrorBoundaryInternal extends Component<LocalizedBoundaryProps, BoundaryState> {
  state: BoundaryState = { failed: false };
  static getDerivedStateFromError(): BoundaryState {
    return { failed: true };
  }
  componentDidCatch(error: Error, info: ErrorInfo): void {
    logger.error('Section render error', {
      module: 'superadmin_gyms_detail',
      errorName: error.name,
      hasComponentStack: Boolean(info.componentStack),
    });
  }
  handleRetry = (): void => {
    this.setState({ failed: false });
  };
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <section
        role="alert"
        aria-labelledby={this.props.headingId}
        data-testid={this.props.testId ?? 'gyms_detail-render-error'}
        className={
          this.props.variant === 'inline'
            ? 'rounded-xl border border-border bg-card p-6 text-center shadow-card'
            : 'min-h-64 rounded-xl border border-border bg-card p-8 text-center shadow-card'
        }
      >
        <h2 id={this.props.headingId} className="text-base font-semibold text-text-primary">
          {this.props.title}
        </h2>
        <button
          type="button"
          onClick={this.handleRetry}
          className="mt-4 min-h-11 rounded-md bg-primary hover:bg-primary-hover px-4 py-2 text-sm font-semibold text-on-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors motion-safe:duration-base motion-safe:active:scale-95 cursor-pointer"
        >
          {this.props.retry}
        </button>
      </section>
    );
  }
}

export function SuperadminGymsDetailErrorBoundary({ children, variant = 'default', testId }: BoundaryProps) {
  const t = useTranslations('superadmin_gyms');
  const headingId = useId();
  return (
    <SuperadminGymsDetailErrorBoundaryInternal
      headingId={headingId}
      variant={variant}
      testId={testId}
      title={t('ui.boundary_title')}
      retry={t('ui.boundary_retry')}
    >
      {children}
    </SuperadminGymsDetailErrorBoundaryInternal>
  );
}
