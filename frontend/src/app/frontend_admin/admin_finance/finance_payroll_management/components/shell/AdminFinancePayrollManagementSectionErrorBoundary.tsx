"use client";
// RESPONSIBILITY: Isolates section-level render failures inside finance_payroll_management so sibling sections stay usable.
// DATA FLOW: child render error -> sanitized monitoring adapter -> accessible localized section retry UI.

import { Component } from 'react';
import type { ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { ADMIN_FINANCE_PAYROLL_ROUTES } from '@/app/frontend_admin/admin_finance/finance_payroll_management/config/admin_finance_payroll_management.url_config';
import { logErrorToMonitoring } from '@/app/frontend_admin/admin_finance/finance_payroll_management/utils/AdminFinancePayrollManagementMonitoring';

interface SectionErrorFallbackProps {
  sectionId: string;
  onRetry: () => void;
}

function SectionErrorFallback({ sectionId, onRetry }: SectionErrorFallbackProps) {
  const t = useTranslations('admin_finance_payroll_management');
  return (
    <div
      role="alert"
      data-testid={`admin_finance_payroll_management-section-error-${sectionId}`}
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

export interface AdminFinancePayrollManagementSectionErrorBoundaryProps {
  sectionId: string;
  children: ReactNode;
  onRetry?: () => void;
}

interface AdminFinancePayrollManagementSectionErrorBoundaryState {
  hasError: boolean;
}

export class AdminFinancePayrollManagementSectionErrorBoundary extends Component<
  AdminFinancePayrollManagementSectionErrorBoundaryProps,
  AdminFinancePayrollManagementSectionErrorBoundaryState
> {
  state: AdminFinancePayrollManagementSectionErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): AdminFinancePayrollManagementSectionErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    logErrorToMonitoring(error, {
      module: `finance_payroll_management:${this.props.sectionId}`,
      route: ADMIN_FINANCE_PAYROLL_ROUTES.root,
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
