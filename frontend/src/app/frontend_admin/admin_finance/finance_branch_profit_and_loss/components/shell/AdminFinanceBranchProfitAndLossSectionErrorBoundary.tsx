"use client";
// RESPONSIBILITY: Isolates runtime render errors per finance_branch_profit_and_loss section with a localized retry fallback and safe monitoring logging.
// DATA FLOW: child section throw -> getDerivedStateFromError/componentDidCatch -> localized alert card + reset (admin_finance/finance_branch_profit_and_loss/components/shell/AdminFinanceBranchProfitAndLossSectionErrorBoundary.tsx)

import React from 'react';
import { AlertCircle, RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { logger } from '@/lib/logger';

export interface AdminFinanceBranchProfitAndLossSectionErrorBoundaryProps {
  sectionId: string;
  children: React.ReactNode;
}

interface InternalProps extends AdminFinanceBranchProfitAndLossSectionErrorBoundaryProps {
  title: string;
  description: string;
  retryLabel: string;
}

interface InternalState {
  hasError: boolean;
}

class SectionErrorBoundaryInner extends React.Component<InternalProps, InternalState> {
  state: InternalState = { hasError: false };

  static getDerivedStateFromError(): InternalState {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    logger.error('Branch P&L section boundary error', {
      module: `finance_branch_profit_and_loss:${this.props.sectionId}`,
      errorName: error.name || 'Error',
    });
  }

  private handleReset = (): void => {
    this.setState({ hasError: false });
  };

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          data-testid={`admin_finance_pnl-section-error-${this.props.sectionId}`}
          className="flex flex-col items-start gap-3 rounded-2xl border border-border bg-danger-bg p-5 text-danger-text shadow-card"
        >
          <div className="flex items-start gap-3">
            <AlertCircle size={18} strokeWidth={2} aria-hidden="true" className="mt-0.5 shrink-0" />
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-text-primary">{this.props.title}</h2>
              <p className="text-sm text-secondary">{this.props.description}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={this.handleReset}
            className="inline-flex min-h-11 min-w-11 items-center gap-2 rounded-lg border border-border bg-card px-4 py-2 text-sm font-medium text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors motion-safe:duration-base"
          >
            <RotateCcw size={18} strokeWidth={2} aria-hidden="true" />
            {this.props.retryLabel}
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

/**
 * Wraps an independently rendered Branch P&L section so a render failure stays contained without crashing the full route.
 * @dependencies Uses @/lib/logger and single-segment next-intl namespace `admin_finance_branch_profit_and_loss`.
 * @edge-case Never renders raw caught error messages or stack traces; reset clears local error state to retry rendering children.
 */
export function AdminFinanceBranchProfitAndLossSectionErrorBoundary({
  sectionId,
  children,
}: AdminFinanceBranchProfitAndLossSectionErrorBoundaryProps) {
  const t = useTranslations('admin_finance_branch_profit_and_loss');
  return (
    <SectionErrorBoundaryInner
      sectionId={sectionId}
      title={t('sectionError.title')}
      description={t('sectionError.description')}
      retryLabel={t('sectionError.retry')}
    >
      {children}
    </SectionErrorBoundaryInner>
  );
}
