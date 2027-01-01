"use client";
// RESPONSIBILITY: Isolates unexpected render failures within an announcements section so sibling sections remain interactive.
// DATA FLOW: Child render exception -> logger -> localized section fallback with Retry recovery.

import { Component, type ErrorInfo, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { logger } from '@/lib/logger';

interface BoundaryProps {
  sectionName: string;
  title: string;
  retryLabel: string;
  children: ReactNode;
}

interface BoundaryState {
  hasError: boolean;
}

class SectionBoundaryImpl extends Component<BoundaryProps, BoundaryState> {
  state: BoundaryState = { hasError: false };

  static getDerivedStateFromError(): BoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    logger.error('AdminCommunicationNoticesAndAnnouncementsSectionErrorBoundary caught render error', {
      sectionName: this.props.sectionName,
      errorName: error.name,
      hasComponentStack: Boolean(info.componentStack),
    });
  }

  private handleRetry = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          data-testid={`announcements-section-error-${this.props.sectionName}`}
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-danger-bg p-4 text-sm text-danger-text"
        >
          <p>{this.props.title}</p>
          <button
            type="button"
            onClick={this.handleRetry}
            className="min-h-11 min-w-11 rounded-lg border border-border bg-card px-3 font-medium text-text-primary hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            {this.props.retryLabel}
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export function AdminCommunicationNoticesAndAnnouncementsSectionErrorBoundary({
  sectionName,
  children,
}: {
  sectionName: string;
  children: ReactNode;
}) {
  const t = useTranslations('admin_communication_notices_and_announcements');
  return (
    <SectionBoundaryImpl
      sectionName={sectionName}
      title={t('sectionError.title')}
      retryLabel={t('sectionError.retry')}
    >
      {children}
    </SectionBoundaryImpl>
  );
}
