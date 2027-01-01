"use client";
// RESPONSIBILITY: Isolates unexpected render failures within a single section of security_permissions_management.
// DATA FLOW: Section subtree error → class boundary → safe translated fallback with retry reset.
import { Component, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { AlertTriangle } from 'lucide-react';
import { logErrorToMonitoring } from '@/app/frontend_admin/admin_security/security_permissions_management/utils/AdminSecurityPermissionsManagementMonitoring';

interface SectionErrorBoundaryProps {
  children: ReactNode;
  sectionName: string;
}

interface InnerProps extends SectionErrorBoundaryProps {
  title: string;
  description: string;
  retryLabel: string;
}

interface BoundaryState {
  hasError: boolean;
}

class SectionErrorBoundaryInner extends Component<InnerProps, BoundaryState> {
  state: BoundaryState = { hasError: false };

  static getDerivedStateFromError(): BoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    logErrorToMonitoring(error, { module: `security_permissions_management:${this.props.sectionName}` });
  }

  private handleReset = (): void => {
    this.setState({ hasError: false });
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-danger-bg p-4"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle size={18} strokeWidth={2} aria-hidden="true" className="mt-0.5 shrink-0 text-danger-text" />
            <div>
              <p className="font-medium text-danger-text">{this.props.title}</p>
              <p className="mt-1 text-sm text-secondary">{this.props.description}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={this.handleReset}
            className="min-h-11 min-w-11 rounded-md border border-border bg-card px-4 text-sm font-medium text-text-primary hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
          >
            {this.props.retryLabel}
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export function AdminSecurityPermissionsManagementSectionErrorBoundary({
  children,
  sectionName,
}: SectionErrorBoundaryProps) {
  const t = useTranslations('permissions');
  return (
    <SectionErrorBoundaryInner
      sectionName={sectionName}
      title={t('PermissionsError.text_06340cfc2a')}
      description={t('AdminPermissionsError.mutationFailed')}
      retryLabel={t('PermissionsError.text_cef2fe093b')}
    >
      {children}
    </SectionErrorBoundaryInner>
  );
}
