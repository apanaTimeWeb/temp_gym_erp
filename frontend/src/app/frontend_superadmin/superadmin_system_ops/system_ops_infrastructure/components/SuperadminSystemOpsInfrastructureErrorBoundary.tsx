// RESPONSIBILITY: Renders recoverable render error boundary for system_ops_infrastructure with sanitized telemetry.
'use client';
import { Component, useId } from 'react';

import { useTranslations } from 'next-intl';

import { logger } from '@/lib/logger';

import type { ErrorInfo, ReactNode } from 'react';

type LocalErrorBoundaryVariant = 'default' | 'inline';
interface LocalErrorBoundaryProps { children: ReactNode; variant?: LocalErrorBoundaryVariant; testId?: string; }
interface LocalErrorBoundaryState { hasError: boolean; }
interface LocalErrorBoundaryCopy { title: string; retry: string; headingId: string; }

class SuperadminSystemOpsInfrastructureErrorBoundaryInner extends Component<LocalErrorBoundaryProps & LocalErrorBoundaryCopy, LocalErrorBoundaryState> {
  state: LocalErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): LocalErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    const componentStackDepth = info.componentStack
      ? info.componentStack.split('\n').filter((line) => line.trim().length > 0).length
      : 0;
    logger.error('Superadmin infrastructure boundary caught render error', {
      name: error.name,
      componentStackDepth,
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
        data-testid={this.props.testId ?? 'SuperadminSystemOpsInfrastructureErrorBoundary-state'}
      >
        <h2 id={this.props.headingId} className="text-base font-semibold text-text-primary" data-testid="SuperadminSystemOpsInfrastructureErrorBoundary-error-message">{this.props.title}</h2>
        <button
          type="button"
          onClick={this.handleRetry}
          className="mt-4 min-h-11 min-w-11 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-on-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all motion-safe:duration-base ease-in-out motion-safe:active:scale-95"
          data-testid="SuperadminSystemOpsInfrastructureErrorBoundary-retry"
        >
          {this.props.retry}
        </button>
      </section>
    );
  }
}

/** Catches render-time errors at page or inline feature boundaries and exposes a safe localized retry state. */
export function SuperadminSystemOpsInfrastructureErrorBoundary({ children, variant = 'default' }: LocalErrorBoundaryProps) {
  const t = useTranslations('superadmin_system_ops_infrastructure');
  const headingId = useId();
  return (
    <SuperadminSystemOpsInfrastructureErrorBoundaryInner
      variant={variant}
      headingId={headingId}
      testId="SuperadminSystemOpsInfrastructureErrorBoundary-state"
      title={t('ui.error_title')}
      retry={t('ui.retry')}
    >
      {children}
    </SuperadminSystemOpsInfrastructureErrorBoundaryInner>
  );
}
