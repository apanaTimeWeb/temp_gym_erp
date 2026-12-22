// RESPONSIBILITY: Isolates unexpected runtime errors within the Superadmin Notifications workspace.
'use client';

import { Component, useId, type ErrorInfo, type ReactNode } from 'react';

import { AlertTriangle, RefreshCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { logger } from '@/lib/logger';

interface NotificationsSectionFallbackProps {
  onRetry: () => void;
}

function NotificationsSectionFallback({ onRetry }: NotificationsSectionFallbackProps) {
  const t = useTranslations('superadmin_communication_notifications');
  const titleId = useId();

  return (
    <div
      role="alert"
      aria-labelledby={titleId}
      className="flex flex-col items-center justify-center gap-3 rounded-xl border border-danger bg-danger-bg p-6 text-center"
      data-testid="communication_notifications-section-error-boundary"
    >
      <AlertTriangle size={18} strokeWidth={2} className="text-danger-text" aria-hidden="true" />
      <p id={titleId} className="text-sm font-semibold text-danger-text">{t('ui.boundary_title')}</p>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex min-h-11 min-w-11 items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-on-primary hover:bg-primary-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page cursor-pointer"
      >
        <RefreshCcw size={18} strokeWidth={2} aria-hidden="true" />
        <span>{t('ui.boundary_retry')}</span>
      </button>
    </div>
  );
}

interface NotificationsSectionErrorBoundaryProps {
  children: ReactNode;
  onRetry?: () => void;
}

interface NotificationsSectionErrorBoundaryState {
  hasError: boolean;
}

export class SuperadminCommunicationNotificationsSectionErrorBoundary extends Component<
  NotificationsSectionErrorBoundaryProps,
  NotificationsSectionErrorBoundaryState
> {
  state: NotificationsSectionErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): NotificationsSectionErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    logger.error('Notifications section error boundary caught error', {
      name: error.name,
      componentStackDepth: info.componentStack?.split('\n').length ?? 0,
    });
  }

  private handleReset = (): void => {
    this.setState({ hasError: false });
    this.props.onRetry?.();
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return <NotificationsSectionFallback onRetry={this.handleReset} />;
    }
    return this.props.children;
  }
}

export default SuperadminCommunicationNotificationsSectionErrorBoundary;
