"use client";
// RESPONSIBILITY: Isolates runtime failures inside individual sections of the salary advance management screen.
// DATA FLOW: section render error → sanitized monitoring event → localized alert fallback with retry button.

import { Component, type ReactNode } from 'react';
import { RefreshCw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { logErrorToMonitoring } from '@/app/frontend_admin/admin_finance/finance_salary_advance_management/utils/AdminFinanceSalaryAdvanceManagementMonitoring';

interface SectionErrorBoundaryProps {
  sectionId: string;
  children: ReactNode;
}

interface SectionErrorBoundaryInnerProps extends SectionErrorBoundaryProps {
  title: string;
  description: string;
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

  componentDidCatch(error: Error): void {
    logErrorToMonitoring(error, {
      module: `finance_salary_advance_management:${this.props.sectionId}`,
    });
  }

  private handleRetry = (): void => {
    this.setState({ hasError: false });
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <section
          role="alert"
          data-testid={`finance_salary_advance_management-section-error-${this.props.sectionId}`}
          className="rounded-xl border border-border bg-danger-bg p-5 text-danger-text"
        >
          <h2 className="text-base font-bold text-danger-text">{this.props.title}</h2>
          <p className="mt-1 text-sm text-secondary">{this.props.description}</p>
          <button
            type="button"
            onClick={this.handleRetry}
            className="mt-3 inline-flex min-h-11 min-w-11 items-center gap-2 rounded-lg border border-border bg-card px-4 py-2 text-sm font-semibold text-text-primary hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
          >
            <RefreshCw size={16} strokeWidth={2} aria-hidden="true" />
            {this.props.retryLabel}
          </button>
        </section>
      );
    }
    return this.props.children;
  }
}

export default function AdminFinanceSalaryAdvanceManagementSectionErrorBoundary({
  sectionId,
  children,
}: SectionErrorBoundaryProps) {
  const t = useTranslations('admin_finance_salary_advance_management');
  return (
    <SectionErrorBoundaryInner
      sectionId={sectionId}
      title={t('sectionErrorTitle')}
      description={t('sectionErrorDescription')}
      retryLabel={t('retry')}
    >
      {children}
    </SectionErrorBoundaryInner>
  );
}
