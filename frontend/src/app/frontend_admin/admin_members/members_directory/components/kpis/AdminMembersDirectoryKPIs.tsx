"use client";
// RESPONSIBILITY: Renders the 4 KPI stat cards for the Admin Members module (total, active, expiring, outstanding).
// DATA FLOW: feature data/state and user input → AdminMembersDirectoryKPIs → accessible UI/events routed to owning hooks (admin_members/members_directory/components/kpis/AdminMembersDirectoryKPIs.tsx)

import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';

import { Users, UserCheck, Clock, IndianRupee } from 'lucide-react';
import { useAdminMembersLogic } from '@/app/frontend_admin/admin_members/members_directory/hooks/useAdminMembersDirectoryLogic';
import { useAdminMembersStore } from '@/app/frontend_admin/admin_members/members_directory/state/useAdminMembersDirectoryStore';
import { MEMBER_STATUS_VALUES } from '@/app/frontend_admin/admin_members/members_directory/constants/AdminMembersDirectoryConstants';
import { AdminMembersFormatCurrency } from '@/app/frontend_admin/admin_members/members_directory/utils/AdminMembersDirectoryFormatCurrency';
import { formatNumber } from '@/app/frontend_admin/admin_members/members_directory/utils/AdminMembersDirectoryFormatters';
import { ADMIN_MEMBERS_DIRECTORY_ROUTES } from '@/app/frontend_admin/admin_members/members_directory/config/admin_members_directory.url_config';

/**
 * AdminMembersDirectoryKPIs renders the admin members kpis UI surface and coordinates only the state or handlers required by its owning module.
 * @remarks Business behavior remains inside the feature module and semantic theme tokens are consumed at the JSX boundary.
 * @description AdminMembersDirectoryKPIs: Renders the 4 KPI stat cards for the Admin Members module (total, active, expiring, outstanding).
 * @dependencies Consumes useAdminMembersLogic, AdminMembersFormatCurrency, AdminMembersFormatters.
 * @edge-case Preserves loading, empty, error, permission, and recovery states and keeps API/mutation ownership outside the view layer.
 */
export default function AdminMembersDirectoryKPIs() {
  const t = useTranslations();
  const locale = useLocale();
  const { summary, summaryStatus, retrySummary } = useAdminMembersLogic();
  const { statusFilter, expiryFilter, setStatusFilter, setExpiryFilter } = useAdminMembersStore();
  if (summaryStatus === 'pending') {
    return (
      <div role="status" aria-live="polite" aria-busy="true" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label={t('members.AdminAuditRepair.summaryLoading')}>
        <span className="sr-only">{t('members.AdminAuditRepair.summaryLoading')}</span>
        {['total-members', 'active-members', 'expiring-members', 'outstanding-members'].map((key) => (
          <div key={key} aria-hidden="true" className="h-28 rounded-xl border border-border bg-card p-5">
            <div className="h-3 w-24 motion-safe:animate-pulse rounded bg-skeleton-base"/>
            <div className="mt-4 h-7 w-16 motion-safe:animate-pulse rounded bg-skeleton-base"/>
            <div className="mt-3 h-3 w-32 motion-safe:animate-pulse rounded bg-skeleton-base"/>
          </div>
        ))}
      </div>
    );
  }
  if (summaryStatus === 'error') {
    return <div className="rounded-xl border border-border bg-danger-bg p-4 text-sm text-danger-text" role="alert" data-testid="admin_members-adminmemberskpis-error">
      <p>{t('members.AdminAuditRepair.summaryFailed')}</p>
      <button type="button" onClick={() => void retrySummary()} className="mt-2 min-h-11 min-w-11 rounded-lg px-3 font-semibold text-primary-text underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page" data-testid="members-directory-members-directory-kp-is-retry-summary">{t('members.AdminAuditRepair.retrySummary')}</button>
    </div>;
  }
  if (!summary) return null;

  const cards = [
    {
      id: 'all',
      title: t('members.AdminAuditRepair.totalMembers'),
      value: formatNumber(summary.totalMembers, locale),
      sub: t('members.AdminAuditRepair.newThisMonth', { count: summary.newThisMonth }),
      subColor: 'text-success-text',
      icon: Users,
      iconBg: 'bg-info-bg',
      iconColor: 'text-info-text',
      active: statusFilter === 'all' && expiryFilter === 'all',
      onClick: () => { setStatusFilter('all'); setExpiryFilter('all'); },
    },
    {
      id: 'active',
      title: t('members.AdminAuditRepair.activeMembers'),
      value: formatNumber(summary.activeMembers, locale),
      sub: t('members.AdminAuditRepair.percentOfTotal', { value: Math.round((summary.activeMembers / Math.max(summary.totalMembers, 1)) * 100) }),
      subColor: 'text-secondary',
      icon: UserCheck,
      iconBg: 'bg-success-bg',
      iconColor: 'text-success-text',
      active: statusFilter === MEMBER_STATUS_VALUES.ACTIVE,
      onClick: () => setStatusFilter(statusFilter === MEMBER_STATUS_VALUES.ACTIVE ? 'all' : MEMBER_STATUS_VALUES.ACTIVE),
    },
    {
      id: 'expiring',
      title: t('members.AdminAuditRepair.expiringThisMonth'),
      value: formatNumber(summary.expiringThisMonth, locale),
      sub: t('members.AdminAuditRepair.expiringThisWeek', { count: summary.expiringThisWeek }),
      subColor: 'text-warning-text',
      icon: Clock,
      iconBg: 'bg-warning-bg',
      iconColor: 'text-warning-text',
      active: expiryFilter === 'this_month',
      onClick: () => setExpiryFilter(expiryFilter === 'this_month' ? 'all' : 'this_month'),
    },
    {
      id: 'dues',
      title: t('members.AdminAuditRepair.totalOutstanding'),
      value: AdminMembersFormatCurrency(summary.totalOutstanding, summary.currency, locale),
      sub: t('members.AdminAuditRepair.membersWithDues', { count: summary.pendingMembers }),
      subColor: 'text-danger-text',
      icon: IndianRupee,
      iconBg: 'bg-danger-bg',
      iconColor: 'text-danger-text',
      active: false,
      href: ADMIN_MEMBERS_DIRECTORY_ROUTES.pendingPayments,
    },
  ];

  const accents = {
    all: {
      border: 'border-border hover:border-border-focus',
      surface: 'bg-card',
      topBar: 'bg-info',
      glow: 'bg-info-bg',
      strokeClass: 'text-info-text',
      badge: 'border-border',
    },
    active: {
      border: 'border-border hover:border-border-focus',
      surface: 'bg-card',
      topBar: 'bg-success',
      glow: 'bg-success-bg',
      strokeClass: 'text-success-text',
      badge: 'border-border',
    },
    expiring: {
      border: 'border-border hover:border-border-focus',
      surface: 'bg-card',
      topBar: 'bg-warning',
      glow: 'bg-warning-bg',
      strokeClass: 'text-warning-text',
      badge: 'border-border',
    },
    dues: {
      border: 'border-border hover:border-border-focus',
      surface: 'bg-card',
      topBar: 'bg-danger',
      glow: 'bg-danger-bg',
      strokeClass: 'text-danger-text',
      badge: 'border-border',
    },
  } as const;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4" data-testid="admin_members-adminmemberskpis-summary">
      {cards.map((c) => {
        const Icon = c.icon;
        const accent = accents[c.id as keyof typeof accents] ?? accents.all;
        const inner = (
          <div className={`relative overflow-hidden rounded-2xl p-4 sm:p-5 xl:p-4 border shadow-card motion-safe:transition-all motion-safe:duration-base motion-safe:hover:-translate-y-0.5 text-start w-full h-full flex flex-col justify-between ${accent.surface} ${c.active ? 'border-border-focus ring-2 ring-focus-ring' : accent.border}`}>
            <span aria-hidden="true" className={`pointer-events-none absolute inset-x-0 top-0 h-0.5 ${accent.topBar}`} />
            <span aria-hidden="true" className={`pointer-events-none absolute -end-6 -bottom-6 h-24 w-24 rounded-full blur-2xl opacity-20 ${accent.glow}`} />
            <svg aria-hidden="true" viewBox="0 0 150 45" className={`pointer-events-none absolute bottom-0 end-0 h-14 w-32 opacity-25 ${accent.strokeClass}`}>
              <path d="M0 38 Q25 32 45 26 T90 18 T130 12 T150 6" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
            </svg>
            <div className="relative flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-secondary uppercase tracking-wide leading-tight line-clamp-2">{c.title}</p>
                <p className="text-xl 2xl:text-kpi font-extrabold text-text-primary tabular-nums mt-2 whitespace-nowrap">{c.value}</p>
              </div>
              <div className={`p-2 rounded-xl border flex items-center justify-center shrink-0 shadow-card ${c.iconBg} ${accent.badge}`}>
                <Icon size={18} strokeWidth={2.2} className={c.iconColor} aria-hidden="true" />
              </div>
            </div>
            <p className={`relative text-xs mt-3 pt-2.5 border-t border-border font-medium truncate ${c.subColor}`}>{c.sub}</p>
          </div>
        );
        if (c.href) {
          return (
            <Link key={c.id} href={c.href} className="block h-full no-underline rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page">
              {inner}
            </Link>
          );
        }
        return (
          <button key={c.id} type="button" onClick={c.onClick} aria-pressed={c.active} className="block h-full w-full rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page">
            {inner}
          </button>
        );
      })}
    </div>
  );
}
