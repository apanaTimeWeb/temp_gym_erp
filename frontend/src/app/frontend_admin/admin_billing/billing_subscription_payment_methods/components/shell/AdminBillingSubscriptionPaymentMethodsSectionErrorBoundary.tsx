"use client";
// RESPONSIBILITY: Isolates runtime render errors inside payment-methods sections so sibling UI remains usable.
// DATA FLOW: React error boundary -> safe localized fallback + Retry + sanitized monitoring adapter.

import React from 'react';
import { useTranslations } from 'next-intl';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { logErrorToMonitoring } from '@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/utils/AdminBillingSubscriptionPaymentMethodsMonitoring';

interface SectionFallbackProps {
  sectionName: string;
  onRetry: () => void;
}

function PaymentMethodsSectionErrorFallback({ sectionName, onRetry }: SectionFallbackProps) {
  const t = useTranslations('subscriptions.shared.sectionError');
  return (
    <div
      role="alert"
      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-border bg-danger-bg p-4 text-sm text-danger-text"
      data-testid={`payment-methods-section-error-${sectionName}`}
    >
      <div className="flex items-start gap-2.5 min-w-0">
        <AlertTriangle size={18} strokeWidth={2} className="shrink-0 mt-0.5" aria-hidden="true" />
        <div className="min-w-0">
          <p className="font-semibold text-text-primary">{t('title')}</p>
          <p className="text-xs text-secondary mt-0.5">{t('description')}</p>
        </div>
      </div>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex items-center justify-center gap-2 min-h-11 min-w-11 shrink-0 rounded-lg border border-border bg-card px-3 text-sm font-medium text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors motion-safe:duration-base"
        data-testid={`payment-methods-section-retry-${sectionName}`}
      >
        <RefreshCw size={16} strokeWidth={2} aria-hidden="true" />
        {t('retry')}
      </button>
    </div>
  );
}

interface BoundaryProps {
  sectionName: string;
  children: React.ReactNode;
}

interface BoundaryState {
  hasError: boolean;
}

export class AdminBillingSubscriptionPaymentMethodsSectionErrorBoundary extends React.Component<BoundaryProps, BoundaryState> {
  state: BoundaryState = { hasError: false };

  static getDerivedStateFromError(): BoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    logErrorToMonitoring(error, { module: `billing_subscription_payment_methods:${this.props.sectionName}` });
  }

  private readonly handleRetry = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (this.state.hasError) {
      return <PaymentMethodsSectionErrorFallback sectionName={this.props.sectionName} onRetry={this.handleRetry} />;
    }
    return this.props.children;
  }
}
