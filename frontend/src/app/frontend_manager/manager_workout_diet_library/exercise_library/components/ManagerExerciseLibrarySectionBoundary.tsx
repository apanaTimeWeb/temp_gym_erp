// RESPONSIBILITY: Isolates unexpected rendering failures inside an Exercise Library section with an accessible Retry recovery panel.
'use client';

import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';

import { logger } from '@/lib/logger';

export interface ManagerExerciseLibrarySectionBoundaryProps {
  children: ReactNode;
  title: string;
  description: string;
  retryLabel: string;
  resetKey?: string;
  dataTestIdPrefix?: string;
}

interface ManagerExerciseLibrarySectionBoundaryState {
  hasError: boolean;
}

/** @description Class-based React error boundary preserving sibling UI on localized render failures. */
export class ManagerExerciseLibrarySectionBoundary extends Component<
  ManagerExerciseLibrarySectionBoundaryProps,
  ManagerExerciseLibrarySectionBoundaryState
> {
  state: ManagerExerciseLibrarySectionBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ManagerExerciseLibrarySectionBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    logger.error('Exercise library section render error', {
      name: error.name,
      hasComponentStack: Boolean(info.componentStack),
    });
  }

  componentDidUpdate(prevProps: ManagerExerciseLibrarySectionBoundaryProps): void {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false });
    }
  }

  private handleRetry = (): void => {
    this.setState({ hasError: false });
  };

  render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const prefix = this.props.dataTestIdPrefix ?? 'manager_exercise-library-section-boundary';

    return (
      <section
        role="alert"
        data-testid={`${prefix}-fallback`}
        className="rounded-2xl border border-danger bg-danger-bg p-6 text-center space-y-3 shadow-card"
      >
        <div className="space-y-1">
          <h2 className="text-section-title font-bold text-text-primary">{this.props.title}</h2>
          <p className="text-sm text-danger-text">{this.props.description}</p>
        </div>
        <button
          type="button"
          onClick={this.handleRetry}
          data-testid={`${prefix}-retry`}
          className="min-h-11 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary hover:bg-primary-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page cursor-pointer"
        >
          {this.props.retryLabel}
        </button>
      </section>
    );
  }
}
