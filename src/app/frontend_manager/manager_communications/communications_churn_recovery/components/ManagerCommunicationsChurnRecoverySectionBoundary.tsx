// RESPONSIBILITY: Provides a section-level React ErrorBoundary so a failure in KPIs or table keeps the sibling section usable.
'use client';

import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';
import { logger } from '@/lib/logger';

export interface ManagerCommunicationsChurnRecoverySectionBoundaryProps {
  sectionName: string;
  fallbackMessage: string;
  retryLabel: string;
  children: ReactNode;
}

interface SectionBoundaryState {
  hasError: boolean;
}

/** @description Isolates runtime rendering failures to a single section within Churn Recovery with Retry recovery. */
export default class ManagerCommunicationsChurnRecoverySectionBoundary extends Component<
  ManagerCommunicationsChurnRecoverySectionBoundaryProps,
  SectionBoundaryState
> {
  state: SectionBoundaryState = { hasError: false };

  static getDerivedStateFromError(): SectionBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    logger.error('Churn recovery section crashed', {
      section: this.props.sectionName,
      errorName: error.name,
      hasStack: Boolean(info.componentStack),
    });
  }

  private handleReset = (): void => {
    this.setState({ hasError: false });
  };

  render(): ReactNode {
    if (!this.state.hasError) return this.props.children;
    return (
      <section
        role="alert"
        className="rounded-2xl border border-danger bg-danger-bg p-4 flex flex-col sm:flex-row items-center justify-between gap-3"
      >
        <div className="flex items-center gap-2 text-sm text-danger-text font-medium">
          <AlertTriangle size={18} strokeWidth={2} aria-hidden="true" className="shrink-0" />
          <span>{this.props.fallbackMessage}</span>
        </div>
        <button
          type="button"
          onClick={this.handleReset}
          className="min-h-11 min-w-11 px-4 py-2 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
        >
          {this.props.retryLabel}
        </button>
      </section>
    );
  }
}
