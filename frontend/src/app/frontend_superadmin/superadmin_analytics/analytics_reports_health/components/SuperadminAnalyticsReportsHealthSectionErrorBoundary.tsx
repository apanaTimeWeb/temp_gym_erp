// RESPONSIBILITY: React ErrorBoundary isolating Tenant Health panel runtime faults with non-PII logging.
'use client';
import { Component, type ErrorInfo, type ReactNode } from 'react';

import { logger } from '@/lib/logger';

import SuperadminAnalyticsReportsHealthSectionError from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/components/SuperadminAnalyticsReportsHealthSectionError';

interface SectionErrorBoundaryProps {
  children: ReactNode;
  onReset?: () => void;
}

interface SectionErrorBoundaryState {
  hasError: boolean;
}

export default class SuperadminAnalyticsReportsHealthSectionErrorBoundary extends Component<
  SectionErrorBoundaryProps,
  SectionErrorBoundaryState
> {
  state: SectionErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): SectionErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    logger.error('Tenant Health panel render failure', {
      name: error.name,
      hasStack: Boolean(info.componentStack),
    });
  }

  private handleReset = (): void => {
    this.setState({ hasError: false });
    this.props.onReset?.();
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return <SuperadminAnalyticsReportsHealthSectionError onRetry={this.handleReset} />;
    }
    return this.props.children;
  }
}
