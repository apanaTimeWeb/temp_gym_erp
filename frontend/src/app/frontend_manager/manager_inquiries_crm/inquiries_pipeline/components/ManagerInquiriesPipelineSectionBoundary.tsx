// RESPONSIBILITY: Isolates unexpected runtime render errors inside Inquiries Pipeline sections with localized Retry recovery.
'use client';

import { Component, type ErrorInfo, type ReactNode } from 'react';

import { AlertTriangle } from 'lucide-react';

import { logger } from '@/lib/logger';

export interface ManagerInquiriesPipelineSectionBoundaryProps {
  children: ReactNode;
  sectionName: string;
  fallbackTitle: string;
  retryLabel: string;
}

interface ManagerInquiriesPipelineSectionBoundaryState {
  hasError: boolean;
}

/**
 * @description Class error boundary isolating individual Inquiries UI panels so a widget failure never blanks the route.
 * @dependencies `@/lib/logger` and lucide-react AlertTriangle icon.
 * @edge-case Clears error state on Retry click without leaking raw stack traces.
 */
export class ManagerInquiriesPipelineSectionBoundary extends Component<
  ManagerInquiriesPipelineSectionBoundaryProps,
  ManagerInquiriesPipelineSectionBoundaryState
> {
  override state: ManagerInquiriesPipelineSectionBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ManagerInquiriesPipelineSectionBoundaryState {
    return { hasError: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    logger.error('Inquiries section render failure', {
      module: 'manager/inquiries_pipeline',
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
          data-testid={`manager_inquiries-section-error-${this.props.sectionName}`}
          className="rounded-2xl border border-danger bg-danger-bg p-6 text-center space-y-3"
        >
          <AlertTriangle size={18} strokeWidth={2} className="mx-auto text-danger-text" aria-hidden="true" />
          <p className="text-sm font-semibold text-danger-text">{this.props.fallbackTitle}</p>
          <button
            type="button"
            onClick={this.handleRetry}
            data-testid={`manager_inquiries-section-retry-${this.props.sectionName}`}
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
