"use client";
// RESPONSIBILITY: Isolates section-level render failures inside finance_profit_and_loss_report so filters/header stay usable.
// DATA FLOW: child render error -> sanitized monitoring adapter -> accessible localized section retry UI.

import { Component } from 'react';
import type { ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { ADMIN_FINANCE_PROFIT_AND_LOSS_REPORT_ROUTES } from '@/app/frontend_admin/admin_finance/finance_profit_and_loss_report/config/admin_finance_profit_and_loss_report.url_config';
import { logErrorToMonitoring } from '@/app/frontend_admin/admin_finance/finance_profit_and_loss_report/utils/AdminFinanceProfitAndLossReportMonitoring';

interface SectionErrorFallbackProps {
  sectionId: string;
  onRetry: () => void;
}

function SectionErrorFallback({ sectionId, onRetry }: SectionErrorFallbackProps) {
  const t = useTranslations('admin_finance_profit_and_loss_report');
  return (
    <div
      role="alert"
      data-testid={`admin_finance_profit_and_loss_report-section-error-${sectionId}`}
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

export interface AdminFinanceProfitAndLossReportSectionErrorBoundaryProps {
  sectionId: string;
  children: ReactNode;
  onRetry?: () => void;
}

interface AdminFinanceProfitAndLossReportSectionErrorBoundaryState {
  hasError: boolean;
}

export class AdminFinanceProfitAndLossReportSectionErrorBoundary extends Component<
  AdminFinanceProfitAndLossReportSectionErrorBoundaryProps,
  AdminFinanceProfitAndLossReportSectionErrorBoundaryState
> {
  state: AdminFinanceProfitAndLossReportSectionErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): AdminFinanceProfitAndLossReportSectionErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    logErrorToMonitoring(error, {
      module: `finance_profit_and_loss_report:${this.props.sectionId}`,
      route: ADMIN_FINANCE_PROFIT_AND_LOSS_REPORT_ROUTES.root,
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
