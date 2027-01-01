"use client";
// RESPONSIBILITY: Isolates runtime render errors within an individual attendance dashboard section without crashing the page.
// DATA FLOW: child render error → SectionErrorBoundary → sanitized monitoring log + localized Retry recovery button.

import { RefreshCw } from 'lucide-react';
import { Component, type ErrorInfo, type ReactNode } from 'react';
import { logErrorToMonitoring } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/utils/AdminAttendanceDashboardMonitoring';

interface SectionErrorBoundaryProps {
  sectionName: string;
  errorTitle: string;
  errorDescription: string;
  retryLabel: string;
  children: ReactNode;
}

interface SectionErrorBoundaryState {
  hasError: boolean;
}

/**
 * @description Class error boundary isolating individual dashboard sections (KPIs, chart, member table, staff table).
 * @dependencies Uses sanitized logErrorToMonitoring so raw error stacks and PII never reach the DOM or telemetry.
 * @edge-case Resets cleanly when user triggers Retry so adjacent sections remain uninterrupted.
 */
export default class AdminAttendanceDashboardSectionErrorBoundary extends Component<
  SectionErrorBoundaryProps,
  SectionErrorBoundaryState
> {
  state: SectionErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): SectionErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, _info: ErrorInfo): void {
    void _info;
    logErrorToMonitoring(error, { module: `attendance_dashboard:${this.props.sectionName}` });
  }

  handleRetry = (): void => {
    this.setState({ hasError: false });
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          data-testid={`attendance-dashboard-section-error-${this.props.sectionName}`}
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-danger bg-danger-bg p-5"
        >
          <div className="min-w-0">
            <p className="text-sm font-semibold text-danger-text">{this.props.errorTitle}</p>
            <p className="text-xs text-secondary mt-0.5">{this.props.errorDescription}</p>
          </div>
          <button
            type="button"
            onClick={this.handleRetry}
            className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-border-input bg-card px-4 text-xs font-semibold text-danger-text hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <RefreshCw size={18} strokeWidth={2} aria-hidden="true" />
            <span>{this.props.retryLabel}</span>
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
