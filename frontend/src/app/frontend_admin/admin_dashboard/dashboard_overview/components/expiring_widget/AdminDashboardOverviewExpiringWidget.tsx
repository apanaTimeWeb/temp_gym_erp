"use client";
// RESPONSIBILITY: Renders the expiring memberships widget showing members expiring this week and month across all branches.
// DATA FLOW: feature data/state and user input → AdminDashboardOverviewExpiringWidget → accessible UI/events routed to owning hooks (admin_dashboard/dashboard_overview/components/expiring_widget/AdminDashboardOverviewExpiringWidget.tsx)

import { useTranslations } from 'next-intl';

import { Clock, AlertTriangle, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { ADMIN_DASHBOARD_ROUTES } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/config/admin_dashboard_overview.url_config';
import { useAdminDashboardLogic } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/hooks/useAdminDashboardOverviewLogic';

/**
 * AdminDashboardOverviewExpiringWidget renders the admin dashboard expiring widget UI surface and coordinates only the state or handlers required by its owning module.
 * @remarks Business behavior remains inside the feature module and semantic theme tokens are consumed at the JSX boundary.
 * @description AdminDashboardOverviewExpiringWidget: Renders the expiring memberships widget showing members expiring this week and month across all branches.
 * @dependencies Consumes admin_dashboard_url_config, useAdminDashboardLogic.
 * @edge-case Preserves loading, empty, error, permission, and recovery states and keeps API/mutation ownership outside the view layer.
 */
export default function AdminDashboardOverviewExpiringWidget() {
  const t = useTranslations();

  const { stats } = useAdminDashboardLogic();
  const expiring = stats?.expiringMemberships ?? [];
  const critical = expiring.filter((member) => member.daysLeft <= 7);

  return (
    <div className="bg-card backdrop-blur-xl border border-border rounded-2xl shadow-card p-4 sm:p-6 flex flex-col h-full">
      <div className="flex items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="p-2.5 bg-warning-bg rounded-xl shrink-0">
            <Clock size={18} strokeWidth={2} aria-hidden="true" className="text-warning-text" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-bold text-text-primary truncate">{t('dashboard.admin_dashboard_expiring_widget.text_8eb6a72b06')}</h2>
            <p className="text-xs text-secondary truncate">{t('dashboard.admin_dashboard_expiring_widget.text_a126722ec0')}</p>
          </div>
        </div>
        {critical.length > 0 && (
          <span className="bg-danger text-on-danger text-xs font-bold px-2 py-0.5 rounded-full shrink-0" data-testid="admin_dashboard-admindashboardexpiringwidget-status-1">
            {critical.length} {t('dashboard.admin_dashboard_expiring_widget.text_4e68dca8ab')}</span>
        )}
      </div>

      <div className="flex-1 space-y-2 overflow-y-auto pe-1">
        {critical.length > 0 && (
          <p className="text-xs font-bold text-danger-text uppercase tracking-wider mb-1 flex items-center gap-1" data-testid="admin_dashboard-admindashboardexpiringwidget-status-2">
            <AlertTriangle size={18} aria-hidden="true" strokeWidth={2} /> {t('dashboard.admin_dashboard_expiring_widget.text_bdf25fc1fa')}</p>
        )}
        {expiring.length === 0 && <p role="status" className="py-8 text-center text-sm text-secondary" data-testid="dashboard-overview-dashboard-overview-expiring-widget-status-region">{t('dashboard.admin_dashboard_expiring_widget.noData')}</p>}
        {expiring.map((m) => (
          <Link
            key={m.id}
            href={`${ADMIN_DASHBOARD_ROUTES.members}?search=${encodeURIComponent(m.name)}`}
            className={`p-3 rounded-xl border flex items-center justify-between gap-3 motion-safe:transition-colors motion-safe:duration-base hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
              m.daysLeft <= 7 ? 'bg-danger-bg border-border' : 'bg-warning-bg border-border'
            }`}
            title={t('dashboard.admin_dashboard_expiring_widget.viewMemberDirectory', { name: m.name })}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-7 h-7 rounded-full bg-primary-subtle flex items-center justify-center text-primary-text text-xs font-bold shrink-0">
                {m.name.charAt(0)}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-text-primary truncate">{m.name}</p>
                <p className="text-xs text-secondary truncate">{m.branch} · {m.plan}</p>
              </div>
            </div>
            <span className={`text-xs font-bold whitespace-nowrap shrink-0 ${m.daysLeft <= 7 ? 'text-danger-text' : 'text-warning-text'}`}>
              {m.daysLeft}{t('dashboard.admin_dashboard_expiring_widget.text_90cc4645c0')}</span>
          </Link>
        ))}
      </div>

      <Link data-testid="admin_dashboard-admin_dashboard-expiring-widget-navigate"
        href={`${ADMIN_DASHBOARD_ROUTES.members}?expiry=this_month`}
        className="w-full min-h-11 mt-4 py-2 border border-border rounded-lg text-xs font-bold text-secondary hover:text-primary-text hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-base flex items-center justify-center gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
      >
        {t('dashboard.admin_dashboard_expiring_widget.text_6c8c925d4a')}<ChevronRight size={18} className="rtl:rotate-180" aria-hidden="true" strokeWidth={2} />
      </Link>
    </div>
  );
}
