"use client";
// RESPONSIBILITY: Isolates section-level render failures with a localized Retry fallback.
import { Component, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { logger } from '@/lib/logger';
import type {
  TrainerAccountSecuritySectionErrorBoundaryProps,
  TrainerAccountSecuritySectionErrorBoundaryState,
} from '@/app/frontend_trainer/trainer_account/account_security/types/TrainerAccountAccountSecurityAuxiliaryTypes';

function SectionFallback({ onRetry, sectionName }: { onRetry: () => void; sectionName: string }) {
  const t = useTranslations('TRAINER_ACCOUNT_SECURITY');
  return (
    <div
      role="alert"
      data-testid={`trainer_account_security-section-error-${sectionName}`}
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
 * @description Section-level React Error Boundary isolating password security controls from route crashes.
 * @dependencies Uses sanitized @/lib/logger metadata; never renders raw error messages, passwords, or stacks.
 * @edge-case Resets cleanly via Retry button without leaking form state or error internals.
 */
export default class TrainerAccountSecuritySectionErrorBoundary extends Component<
  TrainerAccountSecuritySectionErrorBoundaryProps,
  TrainerAccountSecuritySectionErrorBoundaryState
> {
  public state: TrainerAccountSecuritySectionErrorBoundaryState = { hasError: false };

  public static getDerivedStateFromError(): TrainerAccountSecuritySectionErrorBoundaryState {
    return { hasError: true };
  }

  public componentDidCatch(): void {
    logger.error('Security section render failure', {
      module: `account_security:${this.props.sectionName}`,
      route: this.props.route,
    });
  }

  private handleRetry = (): void => {
    this.setState({ hasError: false });
  };

  public render(): ReactNode {
    if (this.state.hasError) {
      return <SectionFallback onRetry={this.handleRetry} sectionName={this.props.sectionName} />;
    }
    return this.props.children;
  }
}
