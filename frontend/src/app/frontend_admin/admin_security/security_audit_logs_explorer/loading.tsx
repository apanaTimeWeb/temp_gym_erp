// RESPONSIBILITY: Renders the async Server Component loading shell for security_audit_logs_explorer.
// DATA FLOW: Next.js route suspense boundary → localized loading status → decorative semantic skeleton placeholders.

import { getTranslations } from 'next-intl/server';
import AdminNavigationLayoutTableSkeleton from '@/app/frontend_admin/admin_security/security_audit_logs_explorer/components/AdminSecurityAuditLogsExplorerTableSkeleton';

/**
 * AdminAuditLogsLoading renders the admin audit logs loading UI surface with localized status announcements.
 * @remarks Business behavior remains inside the feature module and semantic theme tokens are consumed at the JSX boundary.
 */
export default async function AdminAuditLogsLoading() {
  const t = await getTranslations('audit_logs');
  return (
    <div
      className="p-4 sm:p-6 space-y-5"
      role="status"
      aria-live="polite"
      aria-busy="true"
      data-testid="admin_audit_logs-loading-state"
    >
      <span className="sr-only">{t('AdminAuditRepair.loadingSummary')}</span>
      <div aria-hidden="true" className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={`audit-logs-skeleton-${i}`} className="h-24 bg-skeleton-base rounded-xl motion-safe:animate-pulse border border-border motion-safe:duration-base" />
          ))}
        </div>
        <div className="h-20 bg-skeleton-base rounded-xl motion-safe:animate-pulse border border-border motion-safe:duration-base" />
      </div>
      <AdminNavigationLayoutTableSkeleton rows={8} cols={6} />
    </div>
  );
}
