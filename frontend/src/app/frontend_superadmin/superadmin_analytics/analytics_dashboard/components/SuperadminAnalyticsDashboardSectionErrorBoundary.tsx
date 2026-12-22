// RESPONSIBILITY: Section-level ErrorBoundary isolating runtime failures in charts or KPI blocks inside analytics_dashboard.
'use client';

import { Component, useId } from 'react';

import { useTranslations } from 'next-intl';

import { logger } from '@/lib/logger';

import type { ReactNode } from 'react';

interface SectionErrorBoundaryProps {
  children: ReactNode;
  sectionName: string;
}

interface SectionErrorBoundaryInnerProps extends SectionErrorBoundaryProps {
  title: string;
  retryLabel: string;
  headingId: string;
}

interface SectionErrorBoundaryState {
  hasError: boolean;
}

class SectionErrorBoundaryInner extends Component<SectionErrorBoundaryInnerProps, SectionErrorBoundaryState> {
  state: SectionErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): SectionErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    logger.error('analytics_dashboard section error boundary caught render failure', {
      sectionName: this.props.sectionName,
      name: error.name,
      hasStack: Boolean(error.stack),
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
        data-testid={`analytics_dashboard-section-boundary-${this.props.sectionName}`}
      >
        <h2 id={this.props.headingId} className="text-base font-semibold text-text-primary">{this.props.title}</h2>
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

/** Isolates runtime chart/KPI render crashes with one-click localized recovery. */
export function SuperadminAnalyticsDashboardSectionErrorBoundary({
  children,
  sectionName,
}: SectionErrorBoundaryProps) {
  const t = useTranslations('superadmin_analytics');
  const headingId = useId();
  return (
    <SectionErrorBoundaryInner
      sectionName={sectionName}
      headingId={headingId}
      title={t('ui.boundary_title')}
      retryLabel={t('ui.boundary_retry')}
    >
      {children}
    </SectionErrorBoundaryInner>
  );
}
