// RESPONSIBILITY: Isolates unexpected runtime render errors inside Grievance sections with localized Retry recovery.
'use client';

import { Component, type ErrorInfo, type ReactNode } from 'react';

import { AlertTriangle } from 'lucide-react';

import { logger } from '@/lib/logger';

export interface ManagerGrievanceResolutionSectionBoundaryProps {
  children: ReactNode;
  sectionName: string;
  fallbackTitle: string;
  retryLabel: string;
}

interface ManagerGrievanceResolutionSectionBoundaryState {
  hasError: boolean;
}

/**
 * @description Class error boundary isolating Grievance UI panels so a render failure never blanks the route shell.
 * @dependencies `@/lib/logger` and lucide-react AlertTriangle icon.
 * @edge-case Resets error state on Retry click without exposing raw stack traces.
 */
export class ManagerGrievanceResolutionSectionBoundary extends Component<
  ManagerGrievanceResolutionSectionBoundaryProps,
  ManagerGrievanceResolutionSectionBoundaryState
> {
  override state: ManagerGrievanceResolutionSectionBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ManagerGrievanceResolutionSectionBoundaryState {
    return { hasError: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    logger.error('Grievance section render failure', {
      module: 'manager/grievance_resolution',
      section: this.props.sectionName,
      errorName: error.name,
      hasComponentStack: Boolean(info.componentStack),
    });
  }

  private handleRetry = (): void => {
    this.setState({ hasError: false });
  };

  override render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          data-testid={`manager_grievance-section-error-${this.props.sectionName}`}
          className="rounded-2xl border border-danger bg-danger-bg p-6 text-center space-y-3"
        >
          <AlertTriangle size={18} strokeWidth={2} className="mx-auto text-danger-text" aria-hidden="true" />
          <p className="text-sm font-semibold text-danger-text">{this.props.fallbackTitle}</p>
          <button
            type="button"
            onClick={this.handleRetry}
            data-testid={`manager_grievance-section-retry-${this.props.sectionName}`}
            className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:bg-primary-hover motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page cursor-pointer"
          >
            {this.props.retryLabel}
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
