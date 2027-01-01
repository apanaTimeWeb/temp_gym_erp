// RESPONSIBILITY: Section-level React ErrorBoundary isolating Global Audit filters/table failures safely.
'use client';
import { Component, useId, type ReactNode } from 'react';

import { RefreshCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { logger } from '@/lib/logger';

interface SectionErrorBoundaryProps {
  children: ReactNode;
  onReset?: () => void;
}

interface SectionErrorBoundaryState {
  hasError: boolean;
}

function SectionFallback({ onRetry }: { onRetry: () => void }) {
  const t = useTranslations('superadmin_audit_compliance_global_audit');
  const titleId = useId();

  return (
    <div
      className="rounded-2xl border border-border bg-danger-bg p-6 text-center shadow-card"
      role="alert"
      aria-labelledby={titleId}
    >
      <h2 id={titleId} className="font-medium text-danger-text">
        {t('ui.global_audit_logs_could_not_be_loaded_a4731105')}
      </h2>
      <button
        type="button"
        onClick={onRetry}
        className="mt-3 inline-flex min-h-11 min-w-11 items-center gap-2 rounded-xl border border-border bg-card px-4 py-2 text-sm font-medium text-text-primary hover:bg-surface-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
      >
        <RefreshCcw size={18} strokeWidth={2} aria-hidden="true" />
        {t('ui.retry_6327b4e5')}
      </button>
    </div>
  );
}

export default class SuperadminAuditComplianceGlobalAuditOverviewSectionErrorBoundary extends Component<
  SectionErrorBoundaryProps,
  SectionErrorBoundaryState
> {
  state: SectionErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): SectionErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    logger.error('Global Audit Overview section render failure', { name: error.name });
  }

  private handleReset = (): void => {
    this.setState({ hasError: false });
    this.props.onReset?.();
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return <SectionFallback onRetry={this.handleReset} />;
    }
    return this.props.children;
  }
}
