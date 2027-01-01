// RESPONSIBILITY: Renders the Superadmin tickets module error fallback with accessible recovery and non-PII logging.
'use client';

import { Component, useId, type ErrorInfo, type ReactNode } from 'react';

import { useTranslations } from 'next-intl';

import { logger } from '@/lib/logger';

type LocalErrorBoundaryVariant = 'default' | 'inline';
interface LocalErrorBoundaryProps { children: ReactNode; variant?: LocalErrorBoundaryVariant; testId?: string; }
interface LocalErrorBoundaryState { hasError: boolean; }
interface LocalErrorBoundaryCopy { title: string; retry: string; headingId: string; }

class SuperadminSupportTicketsManagementErrorBoundaryInner extends Component<LocalErrorBoundaryProps & LocalErrorBoundaryCopy, LocalErrorBoundaryState> {
  state: LocalErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): LocalErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    logger.error('Support tickets error boundary caught error', {
      name: error.name,
      hasStack: Boolean(info.componentStack),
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
        className={compact ? 'rounded-xl border border-border bg-card p-6 text-center' : 'min-h-64 rounded-xl border border-border bg-card p-8 text-center'}
        role="alert"
        aria-labelledby={this.props.headingId}
        data-testid={this.props.testId ?? 'SuperadminSupportTicketsManagementErrorBoundary-state'}
      >
        <h2 id={this.props.headingId} className="text-base font-semibold text-text-primary" data-testid="SuperadminSupportTicketsManagementErrorBoundary-error-message">{this.props.title}</h2>
        <button
          type="button"
          onClick={this.handleRetry}
          className="mt-4 min-h-11 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-on-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all motion-safe:duration-base ease-in-out motion-safe:active:scale-95 cursor-pointer"
          data-testid="SuperadminSupportTicketsManagementErrorBoundary-retry"
        >
          {this.props.retry}
        </button>
      </section>
    );
  }
}

/** Catches render-time errors at page or inline feature boundaries and exposes a safe retry state. */
export function SuperadminSupportTicketsManagementErrorBoundary({ children, variant = 'default' }: LocalErrorBoundaryProps) {
  const t = useTranslations('superadmin_support_tickets');
  const headingId = useId();
  return (
    <SuperadminSupportTicketsManagementErrorBoundaryInner
      variant={variant}
      headingId={headingId}
      testId="SuperadminSupportTicketsManagementErrorBoundary-state"
      title={t('ui.error_boundary_title')}
      retry={t('ui.retry')}
    >
      {children}
    </SuperadminSupportTicketsManagementErrorBoundaryInner>
  );
}
