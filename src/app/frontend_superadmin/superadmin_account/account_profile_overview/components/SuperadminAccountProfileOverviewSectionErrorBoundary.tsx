// RESPONSIBILITY: Section-level React Error Boundary isolating render failures inside account_profile_overview sections.
'use client';

import { Component, useId, type ErrorInfo, type ReactNode } from 'react';

import { AlertTriangle, RefreshCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { logger } from '@/lib/logger';

interface SectionErrorBoundaryProps {
  children: ReactNode;
  sectionName: string;
}

interface SectionErrorBoundaryInnerProps extends SectionErrorBoundaryProps {
  headingId: string;
  title: string;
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

  componentDidCatch(error: Error, info: ErrorInfo): void {
    logger.error('Section render error', {
      module: 'superadmin_account_profile_overview',
      section: this.props.sectionName,
      errorName: error.name,
      hasComponentStack: Boolean(info.componentStack),
    });
  }

  private handleReset = (): void => {
    this.setState({ hasError: false });
  };

  render(): ReactNode {
    if (!this.state.hasError) return this.props.children;
    return (
      <div
        role="alert"
        aria-labelledby={this.props.headingId}
        className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-danger-text bg-danger-bg p-6 text-center"
      >
        <AlertTriangle size={18} strokeWidth={2} className="text-danger-text" aria-hidden="true" />
        <p id={this.props.headingId} className="text-sm font-semibold text-danger-text">
          {this.props.title}
        </p>
        <button
          type="button"
          onClick={this.handleReset}
          className="min-h-11 inline-flex items-center justify-center gap-2 rounded-lg border border-danger-text bg-card px-4 py-2 text-sm font-medium text-danger-text hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page cursor-pointer"
        >
          <RefreshCcw size={18} strokeWidth={2} aria-hidden="true" />
          {this.props.retryLabel}
        </button>
      </div>
    );
  }
}

/**
 * @description Wraps an independent UI section in a recoverable Error Boundary with localized fallback copy.
 * @dependencies Uses centralized logger and feature-local next-intl translations.
 * @edge-case Prevents a single card render exception from crashing sibling sections on the route.
 */
export default function SuperadminAccountProfileOverviewSectionErrorBoundary({
  children,
  sectionName,
}: SectionErrorBoundaryProps) {
  const t = useTranslations('superadmin_account_profile_overview');
  const headingId = useId();
  return (
    <SectionErrorBoundaryInner
      headingId={headingId}
      sectionName={sectionName}
      title={t('ui.boundary_title')}
      retryLabel={t('ui.boundary_retry')}
    >
      {children}
    </SectionErrorBoundaryInner>
  );
}
