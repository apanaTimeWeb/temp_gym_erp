"use client";
// Domain shell: secondary navigation for Sales operations only; Sales reports live exclusively under the Reports domain nav.
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import AdminReportsDomainSubNav from '@/app/frontend_admin/admin_navigation/components/reports_nav/AdminReportsDomainSubNav';
import { isAdminReportPathname } from '@/app/frontend_admin/admin_navigation/constants/AdminNavigationShellNavConstants';
import { ADMIN_NAVIGATION_ROUTES } from '@/app/frontend_admin/admin_navigation/config/admin_navigation_shell.url_config';

const LEAVES = ADMIN_NAVIGATION_ROUTES.leaves;

const NAV_ITEMS = [
  { href: LEAVES.salesOverview, labelKey: 'admin_navigation.AdminNavigation.salesTabs.overview' },
  { href: LEAVES.salesMemberships, labelKey: 'admin_navigation.AdminNavigation.salesTabs.allMemberships' },
  { href: LEAVES.salesStoreSales, labelKey: 'admin_navigation.AdminNavigation.salesTabs.storeSales' },
  { href: LEAVES.salesPendingPayments, labelKey: 'admin_navigation.AdminNavigation.salesTabs.pendingPayments' },
] as const;

export default function AdminSalesDomainLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const t = useTranslations();
  const isReport = isAdminReportPathname(pathname);

  return (
    <div className="min-h-full bg-page text-text-primary trainer-aurora-canvas">
      {isReport ? (
        <AdminReportsDomainSubNav />
      ) : (
        <nav aria-label={t('admin_navigation.AdminNavigation.salesNavigation')} className="border-b border-border bg-header-translucent backdrop-blur-md px-3 py-2.5 sm:px-6">
          <div className="flex items-center gap-2 overflow-x-auto trainer-shell-scrollbar">
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={`inline-flex min-h-11 min-w-11 shrink-0 items-center rounded-xl border px-3.5 py-1.5 text-xs sm:text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all ${
                    active
                      ? 'border-border-focus bg-primary-subtle text-primary-text shadow-card'
                      : 'border-transparent text-secondary hover:bg-surface-hover hover:text-text-primary'
                  }`}
                >
                  {t(item.labelKey)}
                </Link>
              );
            })}
          </div>
        </nav>
      )}
      {children}
    </div>
  );
}
