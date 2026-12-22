// RESPONSIBILITY: Feature-local client ErrorBoundary isolating white-labeling table and drawer render crashes with safe retry and sanitized telemetry.
'use client';

import React, { Component, useId } from 'react';

import { AlertTriangle, RefreshCw } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { logger } from '@/lib/logger';

import type { ErrorInfo, ReactNode } from 'react';

interface SectionErrorBoundaryFallbackProps {
  onRetry: () => void;
}

function SectionErrorBoundaryFallback({ onRetry }: SectionErrorBoundaryFallbackProps) {
  const t = useTranslations('superadmin_platform_configuration_white_labeling');
  const titleId = useId();
  return (
    <div
      role="alert"
      aria-labelledby={titleId}
      data-testid="superadmin_platform_configuration_white_labeling-section-error-boundary"
      className="flex flex-col items-center justify-center gap-3 rounded-xl border border-border bg-danger-bg p-6 text-center shadow-card"
    >
      <AlertTriangle size={18} strokeWidth={2} className="text-danger-text" aria-hidden="true" />
      <h2 id={titleId} className="text-sm font-semibold text-danger-text">{t('ui.boundary_title')}</h2>
      <button
        type="button"
        onClick={onRetry}
        data-testid="superadmin_platform_configuration_white_labeling-section-retry"
        className="inline-flex min-h-11 min-w-11 cursor-pointer items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-on-primary hover:bg-primary-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
      >
        <RefreshCw size={18} strokeWidth={2} aria-hidden="true" />
        <span>{t('ui.boundary_retry')}</span>
      </button>
    </div>
  );
}

interface SectionErrorBoundaryProps {
  children: ReactNode;
  onRetry?: () => void;
}

interface SectionErrorBoundaryState {
  hasError: boolean;
}

/** Isolates unexpected render failures within white-labeling sections without crashing the outer Superadmin shell. */
export class SuperadminPlatformConfigurationWhiteLabelingSettingsSectionErrorBoundary extends Component<
  SectionErrorBoundaryProps,
  SectionErrorBoundaryState
> {
  public state: SectionErrorBoundaryState = { hasError: false };

  public static getDerivedStateFromError(): SectionErrorBoundaryState {
    return { hasError: true };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    const componentStackDepth = info.componentStack
      ? info.componentStack.split('\n').filter((line) => line.trim().length > 0).length
      : 0;
    logger.error('Superadmin white-labeling section boundary caught render error', {
      name: error.name,
      componentStackDepth,
    });
  }

  private readonly handleRetry = (): void => {
    this.setState({ hasError: false });
    this.props.onRetry?.();
  };

  public render(): ReactNode {
    if (this.state.hasError) {
      return <SectionErrorBoundaryFallback onRetry={this.handleRetry} />;
    }
    return this.props.children;
  }
}

export default SuperadminPlatformConfigurationWhiteLabelingSettingsSectionErrorBoundary;
