"use client";
// RESPONSIBILITY: Isolates runtime render failures to a single Weekly Availability section without crashing the page.
import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { logger } from '@/lib/logger';
import type { TrainerOperationsWeeklyAvailabilitySectionErrorBoundaryProps } from '@/app/frontend_trainer/trainer_operations/operations_weekly_availability/types/TrainerOperationsWeeklyAvailabilitySectionErrorBoundaryProps';

interface BoundaryState {
  hasError: boolean;
}

interface InnerBoundaryProps extends TrainerOperationsWeeklyAvailabilitySectionErrorBoundaryProps {
  title: string;
  description: string;
  retryLabel: string;
}

class SectionErrorBoundaryInner extends Component<InnerBoundaryProps, BoundaryState> {
  public override state: BoundaryState = { hasError: false };

  public static getDerivedStateFromError(): BoundaryState {
    return { hasError: true };
  }

  public override componentDidCatch(_error: Error, info: ErrorInfo): void {
    logger.error('Trainer weekly availability section render failure', {
      section: this.props.sectionName,
      componentStackPresent: Boolean(info.componentStack),
    });
  }

  private handleReset = (): void => {
    this.setState({ hasError: false });
  };

  public override render(): ReactNode {
    if (this.state.hasError) {
      return (
        <section
          role="alert"
          aria-label={this.props.sectionName}
          className="flex min-h-36 flex-col items-center justify-center rounded-2xl border border-danger bg-danger-bg p-5 text-center shadow-card"
        >
          <span className="mb-2.5 flex h-10 w-10 items-center justify-center rounded-xl border border-danger bg-card text-danger-text">
            <AlertTriangle size={18} strokeWidth={2} aria-hidden="true" />
          </span>
          <h3 className="text-section-title font-bold text-danger-text">{this.props.title}</h3>
          <p className="mt-1 max-w-sm text-xs text-text-secondary">{this.props.description}</p>
          <button
            type="button"
            onClick={this.handleReset}
            className="mt-3 inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-danger px-4 py-2 text-xs font-semibold text-on-danger hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-opacity motion-safe:duration-fast"
          >
            <RefreshCw size={18} strokeWidth={2} aria-hidden="true" />
            <span>{this.props.retryLabel}</span>
          </button>
        </section>
      );
    }
    return this.props.children;
  }
}

export default function TrainerOperationsWeeklyAvailabilitySectionErrorBoundary({
  sectionName,
  children,
}: TrainerOperationsWeeklyAvailabilitySectionErrorBoundaryProps) {
  const t = useTranslations('TRAINER_SCHEDULE');
  return (
    <SectionErrorBoundaryInner
      sectionName={sectionName}
      title={t('TEXT_WA_SECTION_ERROR_TITLE')}
      description={t('TEXT_WA_SECTION_ERROR_DESCRIPTION')}
      retryLabel={t('TEXT_RETRY')}
    >
      {children}
    </SectionErrorBoundaryInner>
  );
}
