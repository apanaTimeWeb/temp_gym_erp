// RESPONSIBILITY: Isolates unexpected runtime errors within the Superadmin Features Management sections.
'use client';

import { Component, useId, type ErrorInfo, type ReactNode } from 'react';

import { AlertTriangle, RefreshCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { logger } from '@/lib/logger';

interface FeaturesSectionFallbackProps {
  onRetry: () => void;
}

function FeaturesSectionFallback({ onRetry }: FeaturesSectionFallbackProps) {
  const t = useTranslations('superadmin_platform_configuration_features');
  const titleId = useId();

  return (
    <div
      role="alert"
      aria-labelledby={titleId}
      className="flex flex-col items-center justify-center gap-3 rounded-xl border border-border bg-danger-bg p-6 text-center"
      data-testid="superadmin_platform_configuration_features-section-error-boundary"
    >
      <AlertTriangle size={18} strokeWidth={2} className="text-danger-text" aria-hidden="true" />
      <h2 id={titleId} className="text-sm font-semibold text-danger-text">{t('ui.boundary_title')}</h2>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex min-h-11 min-w-11 items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-on-primary hover:bg-primary-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page cursor-pointer"
      >
        <RefreshCcw size={18} strokeWidth={2} aria-hidden="true" />
        <span>{t('ui.boundary_retry')}</span>
      </button>
    </div>
  );
}

interface FeaturesSectionErrorBoundaryProps {
  children: ReactNode;
  onRetry?: () => void;
}

interface FeaturesSectionErrorBoundaryState {
  hasError: boolean;
}

export class SuperadminPlatformConfigurationFeaturesManagementSectionErrorBoundary extends Component<
  FeaturesSectionErrorBoundaryProps,
  FeaturesSectionErrorBoundaryState
> {
  state: FeaturesSectionErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): FeaturesSectionErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    logger.error('Features management section error boundary caught error', {
      name: error.name,
      componentStackDepth: info.componentStack?.split('\n').length ?? 0,
    });
  }

  private handleReset = (): void => {
    this.setState({ hasError: false });
    this.props.onRetry?.();
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return <FeaturesSectionFallback onRetry={this.handleReset} />;
    }
    return this.props.children;
  }
}

export default SuperadminPlatformConfigurationFeaturesManagementSectionErrorBoundary;
