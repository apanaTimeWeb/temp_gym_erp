'use client';
// RESPONSIBILITY: Renders the Superadmin module error fallback and exposes the documented recovery action without leaking internal error details.
import { Component } from 'react';

import { useTranslations } from 'next-intl';

import { logger } from '@/lib/logger';

import type { SuperadminPlatformShellLayoutErrorBoundaryCopy, SuperadminPlatformShellLayoutErrorBoundaryProps, SuperadminPlatformShellLayoutErrorBoundaryState } from '@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_layout/types/superadmin_platform_shell_layout_infrastructure.types';
import type { ErrorInfo } from 'react';

class SuperadminPlatformShellLayoutErrorBoundaryInner extends Component<SuperadminPlatformShellLayoutErrorBoundaryProps & SuperadminPlatformShellLayoutErrorBoundaryCopy, SuperadminPlatformShellLayoutErrorBoundaryState> {
  state: SuperadminPlatformShellLayoutErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): SuperadminPlatformShellLayoutErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    const componentStackDepth = info.componentStack
      ? info.componentStack.split('\n').filter((line) => line.trim().length > 0).length
      : 0;
    logger.error('Superadmin layout error boundary caught render error', {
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
    const headingId = `${this.props.testId ?? 'superadmin_platform_shell_layout-layouterrorboundary-state'}-title`;
    return (
      <section
        className={compact ? 'rounded-xl border border-border bg-card p-6 text-center shadow-card break-words' : 'min-h-64 rounded-xl border border-border bg-card p-8 text-center shadow-card break-words'}
        role="alert"
        aria-labelledby={headingId}
        data-testid={this.props.testId ?? 'SuperadminPlatformShellLayoutStyles-superadmin-layout-error-boundary-SuperadminPlatformShellLayoutStyles-error-boundary-state'}
      >
        <h2 id={headingId} className="text-section-title font-semibold text-text-primary" data-testid="SuperadminPlatformShellLayoutStyles-superadmin-layout-error-boundary-layout-error-boundary-error">{this.props.title}</h2>
        <button
          type="button"
          onClick={this.handleRetry}
          className="mt-4 inline-flex min-h-11 min-w-11 max-w-full items-center justify-center rounded-md border border-border bg-card px-4 py-2 text-sm font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card motion-safe:transition-colors motion-safe:duration-base ease-in-out motion-safe:active:scale-95"
          data-testid="SuperadminPlatformShellLayoutStyles-superadmin-layout-error-boundary-SuperadminPlatformShellLayoutStyles-error-boundary-retry"
        >
          {this.props.retry}
        </button>
      </section>
    );
  }
}

/**
 * @description Catches render-time errors at page or inline feature boundaries and exposes a safe retry state.
 * @dependencies Uses next-intl for localized fallback copy, @/lib/logger for sanitized error telemetry, and React's class error-boundary lifecycle.
 * @edge-case Reset is local to the boundary and never exposes raw exception messages to end users; preserves caller-provided testId.
 */
export function SuperadminPlatformShellLayoutErrorBoundary({
  children,
  variant = 'default',
  testId,
}: SuperadminPlatformShellLayoutErrorBoundaryProps) {
  const t = useTranslations('SuperadminPlatformShellLayoutStyles');
  return (
    <SuperadminPlatformShellLayoutErrorBoundaryInner
      variant={variant}
      testId={testId ?? 'superadmin_platform_shell_layout-layouterrorboundary-state'}
      title={t('ui.error_boundary_title')}
      retry={t('ui.retry')}
    >
      {children}
    </SuperadminPlatformShellLayoutErrorBoundaryInner>
  );
}
