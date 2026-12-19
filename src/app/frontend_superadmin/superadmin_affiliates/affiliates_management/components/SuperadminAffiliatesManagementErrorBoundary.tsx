// RESPONSIBILITY: Section-level React ErrorBoundary isolating affiliates_management runtime render errors.
'use client';

import { Component, useId } from 'react';

import { useTranslations } from 'next-intl';

import { logger } from '@/lib/logger';

import type { ReactNode } from 'react';

export type SuperadminAffiliatesErrorBoundaryVariant = 'default' | 'inline';

interface LocalErrorBoundaryProps {
  children: ReactNode;
  variant?: SuperadminAffiliatesErrorBoundaryVariant;
  testId?: string;
}

interface LocalErrorBoundaryState {
  hasError: boolean;
}

interface LocalErrorBoundaryCopy {
  title: string;
  retry: string;
  headingId: string;
}

class SuperadminAffiliatesManagementErrorBoundaryInner extends Component<
  LocalErrorBoundaryProps & LocalErrorBoundaryCopy,
  LocalErrorBoundaryState
> {
  state: LocalErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): LocalErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    logger.error('affiliates_management section error boundary caught render failure', {
      name: error.name,
      hasStack: Boolean(error.stack),
    });
  }

  handleRetry = (): void => {
    this.setState({ hasError: false });
  };

  render() {
    if (!this.state.hasError) return this.props.children;
    const compact = this.props.variant === 'inline';
    return (
      <section
        className={
          compact
            ? 'rounded-2xl border border-border bg-card p-6 text-center shadow-card'
            : 'min-h-64 rounded-2xl border border-border bg-card p-8 text-center shadow-card'
        }
        role="alert"
        aria-labelledby={this.props.headingId}
        data-testid={this.props.testId ?? 'SuperadminAffiliatesManagementErrorBoundary-state'}
      >
        <h2
          id={this.props.headingId}
          className="text-base font-semibold text-text-primary"
          data-testid="SuperadminAffiliatesManagementErrorBoundary-error-message"
        >
          {this.props.title}
        </h2>
        <button
          type="button"
          onClick={this.handleRetry}
          className="mt-4 min-h-11 rounded-md bg-primary hover:bg-primary-hover px-4 py-2 text-sm font-semibold text-on-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors motion-safe:duration-base motion-safe:active:scale-95 cursor-pointer"
          data-testid="SuperadminAffiliatesManagementErrorBoundary-retry"
        >
          {this.props.retry}
        </button>
      </section>
    );
  }
}

/**
 * @description Catches render-time errors at page or inline section boundaries and exposes a safe retry state.
 * @dependencies Uses next-intl for localized fallback copy, logger for non-PII diagnostics, and React's class error-boundary lifecycle.
 * @edge-case Reset is local to the boundary and never exposes raw exception messages to end users.
 */
export function SuperadminAffiliatesManagementErrorBoundary({
  children,
  variant = 'default',
  testId,
}: LocalErrorBoundaryProps) {
  const t = useTranslations('superadmin_affiliates');
  const headingId = useId();
  return (
    <SuperadminAffiliatesManagementErrorBoundaryInner
      variant={variant}
      testId={testId ?? 'SuperadminAffiliatesManagementErrorBoundary-state'}
      headingId={headingId}
      title={t('ui.error_boundary_title')}
      retry={t('ui.retry')}
    >
      {children}
    </SuperadminAffiliatesManagementErrorBoundaryInner>
  );
}
