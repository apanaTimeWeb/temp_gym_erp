"use client";
// RESPONSIBILITY: Isolates runtime render errors inside individual sections of members_blacklist_management.
// DATA FLOW: section render failure → sanitized monitoring event → localized alert fallback with retry.

import { Component, type ReactNode } from 'react';
import { RefreshCw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { logErrorToMonitoring } from '@/app/frontend_admin/admin_members/members_blacklist_management/utils/AdminMembersBlacklistManagementMonitoring';

interface SectionErrorBoundaryProps {
  sectionId: string;
  children: ReactNode;
}

interface SectionErrorBoundaryInnerProps extends SectionErrorBoundaryProps {
  title: string;
  description: string;
  retryLabel: string;
}

interface SectionErrorBoundaryState {
  hasError: boolean;
}

class SectionErrorBoundaryInner extends Component<SectionErrorBoundaryInnerProps, SectionErrorBoundaryState> {
  state: SectionErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): SectionErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    logErrorToMonitoring(error, { module: `blacklist_management:${this.props.sectionId}` });
  }

  private handleRetry = (): void => {
    this.setState({ hasError: false });
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <section
          role="alert"
          data-testid={`blacklist-section-error-${this.props.sectionId}`}
          className="rounded-2xl border border-border bg-danger-bg p-5 text-danger-text"
        >
          <h2 className="text-base font-bold text-danger-text">{this.props.title}</h2>
          <p className="mt-1 text-sm text-secondary">{this.props.description}</p>
          <button
            type="button"
            onClick={this.handleRetry}
            className="mt-3 inline-flex min-h-11 min-w-11 items-center gap-2 rounded-lg border border-border bg-card px-4 py-2 text-sm font-semibold text-text-primary hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
          >
            <RefreshCw size={16} strokeWidth={2} aria-hidden="true" />
            {this.props.retryLabel}
          </button>
        </section>
      );
    }
    return this.props.children;
  }
}

export default function AdminMembersBlacklistManagementSectionErrorBoundary({
  sectionId,
  children,
}: SectionErrorBoundaryProps) {
  const t = useTranslations();
  return (
    <SectionErrorBoundaryInner
      sectionId={sectionId}
      title={t('admin_members_blacklist_management_links.section_error_title')}
      description={t('admin_members_blacklist_management_links.section_error_description')}
      retryLabel={t('blacklist.table.retry')}
    >
      {children}
    </SectionErrorBoundaryInner>
  );
}
