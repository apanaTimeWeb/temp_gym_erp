"use client";
// RESPONSIBILITY: Isolates runtime render errors per dashboard_overview section with a localized retry fallback and safe monitoring logging.
// DATA FLOW: child section throw -> getDerivedStateFromError/componentDidCatch -> localized alert card + reset (admin_dashboard/dashboard_overview/components/shell/AdminDashboardOverviewSectionErrorBoundary.tsx)

import React from 'react';
import { AlertCircle, RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { logErrorToMonitoring } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/utils/AdminDashboardOverviewMonitoring';

export interface AdminDashboardOverviewSectionErrorBoundaryProps {
  sectionId: string;
  children: React.ReactNode;
}

interface AdminDashboardOverviewSectionErrorBoundaryInternalProps extends AdminDashboardOverviewSectionErrorBoundaryProps {
  title: string;
  description: string;
  retryLabel: string;
}

interface AdminDashboardOverviewSectionErrorBoundaryState {
  hasError: boolean;
}

class SectionErrorBoundaryInner extends React.Component<
  AdminDashboardOverviewSectionErrorBoundaryInternalProps,
  AdminDashboardOverviewSectionErrorBoundaryState
> {
  state: AdminDashboardOverviewSectionErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): AdminDashboardOverviewSectionErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    logErrorToMonitoring(error, { module: `dashboard_overview:${this.props.sectionId}` });
  }

  private handleReset = (): void => {
    this.setState({ hasError: false });
  };

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          data-testid={`admin_dashboard_overview-section-error-${this.props.sectionId}`}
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
 * Wraps an independently rendered dashboard section so a render failure stays contained without crashing the full route.
 * @dependencies Uses AdminDashboardOverviewMonitoring and single-segment next-intl namespace `admin_dashboard_overview`.
 * @edge-case Never renders raw caught error messages or stack traces; reset clears local error state to retry rendering children.
 */
export function AdminDashboardOverviewSectionErrorBoundary({
  sectionId,
  children,
}: AdminDashboardOverviewSectionErrorBoundaryProps) {
  const t = useTranslations('admin_dashboard_overview');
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
