// RESPONSIBILITY: Isolates unexpected render errors inside individual progress-comparison sections with a localized Retry action.
"use client";
import { Component, type ErrorInfo, type ReactNode } from 'react';
import { logger } from '@/lib/logger';
import type {
  TrainerCoachingProgressComparisonSectionErrorBoundaryProps,
  TrainerCoachingProgressComparisonSectionErrorBoundaryState,
} from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/types/TrainerCoachingProgressComparisonSectionErrorBoundaryProps';

export default class TrainerCoachingProgressComparisonSectionErrorBoundary extends Component<
  TrainerCoachingProgressComparisonSectionErrorBoundaryProps,
  TrainerCoachingProgressComparisonSectionErrorBoundaryState
> {
  state: TrainerCoachingProgressComparisonSectionErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): TrainerCoachingProgressComparisonSectionErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    logger.error('[coaching_progress_comparison] Section render error', {
      sectionName: this.props.sectionName,
      errorName: error.name,
      hasComponentStack: Boolean(info.componentStack),
    });
  }

  private readonly handleRetry = () => {
    this.setState({ hasError: false });
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="rounded-xl border border-border bg-danger-bg p-5 space-y-3"
          data-testid={`trainer_comparison-section-error-${this.props.sectionName}`}
        >
          <p className="text-sm font-bold text-danger-text">{this.props.title}</p>
          <p className="text-xs text-text-secondary">{this.props.description}</p>
          <button
            type="button"
            onClick={this.handleRetry}
            className="min-h-11 px-4 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            {this.props.retryLabel}
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
