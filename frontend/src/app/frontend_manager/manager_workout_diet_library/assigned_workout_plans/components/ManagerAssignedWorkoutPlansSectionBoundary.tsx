// RESPONSIBILITY: Isolates unexpected runtime render failures inside assigned_workout_plans table section.
'use client';

import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';

import { logger } from '@/lib/logger';

export interface ManagerAssignedWorkoutPlansSectionBoundaryProps {
  children: ReactNode;
  title: string;
  message: string;
  retryLabel: string;
}

interface BoundaryState {
  hasError: boolean;
}

export class ManagerAssignedWorkoutPlansSectionBoundary extends Component<ManagerAssignedWorkoutPlansSectionBoundaryProps, BoundaryState> {
  public override state: BoundaryState = { hasError: false };

  public static getDerivedStateFromError(): BoundaryState {
    return { hasError: true };
  }

  public override componentDidCatch(error: Error, info: ErrorInfo): void {
    logger.error('Manager assigned workout plans section render error', {
      module: 'manager_workout_diet_library/assigned_workout_plans',
      errorName: error.name,
      hasComponentStack: Boolean(info.componentStack),
      timestamp: new Date().toISOString(),
    });
  }

  private handleReset = (): void => {
    this.setState({ hasError: false });
  };

  public override render(): ReactNode {
    if (!this.state.hasError) return this.props.children;
    return (
      <div
        role="alert"
        aria-live="assertive"
        data-testid="manager-assigned-workout-plans-section-error-boundary"
        className="rounded-2xl border border-danger bg-danger-bg p-6 text-center space-y-3"
      >
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-card text-danger-text">
          <AlertTriangle size={18} strokeWidth={2} aria-hidden="true" />
        </div>
        <h3 className="text-base font-bold text-text-primary">{this.props.title}</h3>
        <p className="text-sm text-text-secondary">{this.props.message}</p>
        <button
          type="button"
          onClick={this.handleReset}
          data-testid="manager-assigned-workout-plans-section-error-retry"
          className="min-h-11 min-w-28 rounded-xl bg-primary px-5 py-2 text-sm font-semibold text-on-primary hover:bg-primary-hover cursor-pointer motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          {this.props.retryLabel}
        </button>
      </div>
    );
  }
}
