// RESPONSIBILITY: Section-level ErrorBoundary isolating chart and table crashes in cancellations reports.
'use client';

import { Component, useId } from 'react';

import { useTranslations } from 'next-intl';

import { logger } from '@/lib/logger';

import type { ErrorInfo, ReactNode } from 'react';

interface SectionErrorBoundaryProps {
  children: ReactNode;
}

interface SectionErrorBoundaryInnerProps extends SectionErrorBoundaryProps {
  headingId: string;
  title: string;
  retryLabel: string;
}

interface SectionErrorBoundaryState {
  hasError: boolean;
}

class SectionErrorBoundaryInner extends Component<SectionErrorBoundaryInnerProps, SectionErrorBoundaryState> {
  state: SectionErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): SectionErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    logger.error('analytics_reports_cancellations section error boundary caught error', {
      name: error.name,
      hasStack: Boolean(info.componentStack),
    });
  }

  handleRetry = (): void => {
    this.setState({ hasError: false });
  };

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <section
        role="alert"
        aria-labelledby={this.props.headingId}
        className="rounded-2xl border border-danger-text bg-danger-bg p-6 text-center shadow-card"
        data-testid="analytics_reports_cancellations-section-error-boundary"
      >
        <h2 id={this.props.headingId} className="text-base font-semibold text-text-primary">
          {this.props.title}
        </h2>
        <button
          type="button"
          onClick={this.handleRetry}
          className="mt-4 min-h-11 rounded-md bg-primary hover:bg-primary-hover px-4 py-2 text-sm font-semibold text-on-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors motion-safe:duration-base motion-safe:active:scale-95 cursor-pointer"
        >
          {this.props.retryLabel}
        </button>
      </section>
    );
  }
}

/** Isolates runtime chart/table rendering errors with accessible localized recovery. */
export function SuperadminAnalyticsReportsCancellationsSectionErrorBoundary({
  children,
}: SectionErrorBoundaryProps) {
  const t = useTranslations('superadmin_analytics_reports');
  const headingId = useId();
  return (
    <SectionErrorBoundaryInner
      headingId={headingId}
      title={t('ui.boundary_title')}
      retryLabel={t('ui.boundary_retry')}
    >
      {children}
    </SectionErrorBoundaryInner>
  );
}
