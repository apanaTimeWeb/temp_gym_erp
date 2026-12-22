"use client";
// RESPONSIBILITY: Isolates section-level render failures with a localized Retry fallback and sanitized telemetry.
import { Component, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { TrainerInfrastructureErrorReporter } from '@/app/frontend_trainer/trainer_account/account_notifications/utils/TrainerAccountNotificationsTrainerInfrastructureErrorReporter';
import type {
  TrainerAccountNotificationsSectionErrorBoundaryProps,
  TrainerAccountNotificationsSectionErrorBoundaryState,
} from '@/app/frontend_trainer/trainer_account/account_notifications/types/TrainerAccountNotificationsNotificationsTypes';

function SectionFallback({ onRetry, sectionName }: { onRetry: () => void; sectionName: string }) {
  const t = useTranslations('TRAINER_NOTIFICATIONS');
  return (
    <div
      role="alert"
      data-testid={`trainer_notifications-section-error-${sectionName}`}
      className="min-h-24 rounded-2xl border border-danger bg-danger-bg p-5 text-danger-text flex flex-col sm:flex-row sm:items-center justify-between gap-3"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle size={18} strokeWidth={2} className="shrink-0 mt-0.5" aria-hidden="true" />
        <div>
          <h2 className="text-sm font-semibold">{t('TEXT_SECTION_ERROR_TITLE')}</h2>
          <p className="text-sm">{t('TEXT_SECTION_ERROR_DESCRIPTION')}</p>
        </div>
      </div>
      <button
        type="button"
        onClick={onRetry}
        className="min-h-11 min-w-28 inline-flex items-center justify-center gap-2 px-4 rounded-xl bg-danger text-on-danger text-sm font-semibold cursor-pointer motion-safe:transition-all motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
      >
        <RefreshCw size={18} strokeWidth={2} aria-hidden="true" />
        <span>{t('TEXT_RETRY')}</span>
      </button>
    </div>
  );
}

/**
 * @description Section-level React Error Boundary protecting sibling notification panels from cascading crashes.
 * @dependencies Uses sanitized TrainerInfrastructureErrorReporter; never renders raw error messages or stacks.
 * @edge-case Resets cleanly via Retry button without reloading the full route.
 */
export default class TrainerAccountNotificationsSectionErrorBoundary extends Component<
  TrainerAccountNotificationsSectionErrorBoundaryProps,
  TrainerAccountNotificationsSectionErrorBoundaryState
> {
  public state: TrainerAccountNotificationsSectionErrorBoundaryState = { hasError: false };

  public static getDerivedStateFromError(): TrainerAccountNotificationsSectionErrorBoundaryState {
    return { hasError: true };
  }

  public componentDidCatch(): void {
    TrainerInfrastructureErrorReporter({
      module: `account_notifications:${this.props.sectionName}`,
      route: this.props.route,
      timestamp: new Date().toISOString(),
    });
  }

  private handleRetry = (): void => {
    this.setState({ hasError: false, errorDigest: undefined });
  };

  public render(): ReactNode {
    if (this.state.hasError) {
      return <SectionFallback onRetry={this.handleRetry} sectionName={this.props.sectionName} />;
    }
    return this.props.children;
  }
}
