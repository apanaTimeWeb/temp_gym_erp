// RESPONSIBILITY: Feature-local recoverable render error boundary for system_ops_backups.
'use client';

import { Component, useId } from 'react';

import { useTranslations } from 'next-intl';

import { logger } from '@/lib/logger';

import type { ErrorInfo, ReactNode } from 'react';

export type SuperadminSystemOpsBackupsBoundaryVariant = 'default' | 'inline';

interface BoundaryProps {
  children: ReactNode;
  variant?: SuperadminSystemOpsBackupsBoundaryVariant;
  testId?: string;
}

type LocalizedBoundaryProps = BoundaryProps & { title: string; retry: string; headingId: string };
interface BoundaryState {
  failed: boolean;
}

class SuperadminSystemOpsBackupsErrorBoundaryInternal extends Component<LocalizedBoundaryProps, BoundaryState> {
  state: BoundaryState = { failed: false };

  static getDerivedStateFromError(): BoundaryState {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    const componentStackDepth = info.componentStack ? info.componentStack.split('\n').filter(Boolean).length : 0;
    logger.error('system_ops_backups render boundary caught error', { name: error.name || 'Error', componentStackDepth });
  }

  handleRetry = (): void => {
    this.setState({ failed: false });
  };

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <section
        role="alert"
        aria-labelledby={this.props.headingId}
        data-testid={this.props.testId ?? 'system_ops_backups-render-error'}
        className={
          this.props.variant === 'inline'
            ? 'rounded-xl border border-border bg-card p-6 text-center'
            : 'min-h-64 rounded-xl border border-border bg-card p-8 text-center'
        }
      >
        <h2 id={this.props.headingId} className="text-base font-semibold text-text-primary">{this.props.title}</h2>
        <button
          type="button"
          onClick={this.handleRetry}
          className="mt-4 min-h-11 min-w-11 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all motion-safe:active:scale-95 cursor-pointer"
        >
          {this.props.retry}
        </button>
      </section>
    );
  }
}

/** @description Isolates render-time errors within the Backups module and exposes a retry boundary. */
export function SuperadminSystemOpsBackupsErrorBoundary({
  children,
  variant = 'default',
  testId,
}: BoundaryProps) {
  const t = useTranslations('superadmin_system_ops_backups');
  const headingId = useId();
  return (
    <SuperadminSystemOpsBackupsErrorBoundaryInternal
      variant={variant}
      testId={testId}
      headingId={headingId}
      title={t('ui.boundary_title')}
      retry={t('ui.boundary_retry')}
    >
      {children}
    </SuperadminSystemOpsBackupsErrorBoundaryInternal>
  );
}
