"use client";
// RESPONSIBILITY: Isolates section-level render failures inside finance_plan_revenue_analytics so sibling sections stay usable.
// DATA FLOW: child render error -> sanitized logger -> accessible localized section retry UI.

import { Component } from 'react';
import type { ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { logger } from '@/lib/logger';

interface SectionErrorFallbackProps {
  sectionId: string;
  onRetry: () => void;
}

function SectionErrorFallback({ sectionId, onRetry }: SectionErrorFallbackProps) {
  const t = useTranslations('admin_finance_plan_revenue_analytics');
  return (
    <div
      role="alert"
      data-testid={`admin_finance_plan_revenue_analytics-section-error-${sectionId}`}
      className="rounded-2xl border border-danger bg-danger-bg p-6 text-center text-danger-text"
    >
      <h2 className="text-base font-semibold">{t('sectionError.title')}</h2>
      <p className="mt-1 text-sm text-secondary">{t('sectionError.description')}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-danger bg-card px-4 py-2 text-sm font-semibold text-text-primary hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
      >
        {t('sectionError.retry')}
      </button>
    </div>
  );
}

export interface AdminFinancePlanRevenueAnalyticsSectionErrorBoundaryProps {
  sectionId: string;
  children: ReactNode;
  onRetry?: () => void;
}

interface AdminFinancePlanRevenueAnalyticsSectionErrorBoundaryState {
  hasError: boolean;
}

export class AdminFinancePlanRevenueAnalyticsSectionErrorBoundary extends Component<
  AdminFinancePlanRevenueAnalyticsSectionErrorBoundaryProps,
  AdminFinancePlanRevenueAnalyticsSectionErrorBoundaryState
> {
  state: AdminFinancePlanRevenueAnalyticsSectionErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): AdminFinancePlanRevenueAnalyticsSectionErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    logger.error('AdminFinancePlanRevenueAnalyticsSectionErrorBoundary', {
      module: `finance_plan_revenue_analytics:${this.props.sectionId}`,
      name: error.name || 'Error',
    });
  }

  private handleRetry = (): void => {
    this.setState({ hasError: false });
    this.props.onRetry?.();
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return <SectionErrorFallback sectionId={this.props.sectionId} onRetry={this.handleRetry} />;
    }
    return this.props.children;
  }
}
