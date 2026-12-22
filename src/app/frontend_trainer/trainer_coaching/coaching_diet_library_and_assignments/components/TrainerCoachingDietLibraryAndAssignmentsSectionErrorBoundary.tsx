// RESPONSIBILITY: Isolates section-level runtime failures so sibling sections remain usable with a localized retry action.
'use client';

import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { logger } from '@/lib/logger';
import type { TrainerLibrarySectionErrorBoundaryProps } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/types/TrainerCoachingDietLibraryAndAssignmentsSectionErrorBoundaryProps';

interface SectionErrorBoundaryState {
  hasError: boolean;
}

/** Class-based React error boundary that suppresses raw stack/error strings and offers a safe retry action. */
export default class TrainerCoachingDietLibraryAndAssignmentsSectionErrorBoundary extends Component<
  TrainerLibrarySectionErrorBoundaryProps,
  SectionErrorBoundaryState
> {
  public override state: SectionErrorBoundaryState = { hasError: false };

  public static getDerivedStateFromError(): SectionErrorBoundaryState {
    return { hasError: true };
  }

  public override componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    logger.error('trainer_coaching_diet_library_section_error', {
      sectionName: this.props.sectionName,
      errorName: error.name,
      hasComponentStack: Boolean(errorInfo.componentStack),
    });
  }

  private handleRetry = (): void => {
    this.setState({ hasError: false });
    this.props.onRetry?.();
  };

  public override render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div
        role="alert"
        className="rounded-2xl border border-danger bg-danger-bg p-5 text-danger-text flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        data-testid={`trainer_library-section-error-${this.props.sectionName}`}
      >
        <div className="flex items-start gap-3">
          <AlertTriangle size={18} strokeWidth={2} className="shrink-0 mt-0.5 text-danger-text" aria-hidden="true" />
          <div>
            <p className="text-sm font-semibold">{this.props.title}</p>
            <p className="text-xs mt-1">{this.props.description}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={this.handleRetry}
          className="min-h-11 shrink-0 inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
        >
          <RefreshCw size={18} strokeWidth={2} aria-hidden="true" />
          <span>{this.props.retryLabel}</span>
        </button>
      </div>
    );
  }
}
