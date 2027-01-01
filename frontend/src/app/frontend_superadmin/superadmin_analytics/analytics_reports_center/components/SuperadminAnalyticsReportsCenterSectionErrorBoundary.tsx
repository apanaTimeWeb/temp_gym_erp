// RESPONSIBILITY: Section-level React ErrorBoundary isolating report chart/table runtime faults with retry recovery.
'use client';
import { Component, type ReactNode } from 'react';

import { logger } from '@/lib/logger';

import SuperadminAnalyticsReportsCenterSectionError from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/components/SuperadminAnalyticsReportsCenterSectionError';

interface SectionErrorBoundaryProps {
  children: ReactNode;
  onReset?: () => void;
}

interface SectionErrorBoundaryState {
  hasError: boolean;
}

export default class SuperadminAnalyticsReportsCenterSectionErrorBoundary extends Component<
  SectionErrorBoundaryProps,
  SectionErrorBoundaryState
> {
  state: SectionErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): SectionErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    logger.error('Reports Center section render failure', { name: error.name });
  }

  private handleReset = (): void => {
    this.setState({ hasError: false });
    this.props.onReset?.();
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return <SuperadminAnalyticsReportsCenterSectionError onRetry={this.handleReset} />;
    }
    return this.props.children;
  }
}
