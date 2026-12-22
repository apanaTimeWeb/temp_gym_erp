"use client";
// RESPONSIBILITY: Renders the single Reports navigation bar shown only under the Admin Reports domain and report routes.
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { ADMIN_REPORT_NAV_ITEMS } from '@/app/frontend_admin/admin_navigation/constants/AdminNavigationShellNavConstants';

/** Shared domain strip keeping all cross-domain Admin reports under the Reports sidebar item only. */
export default function AdminReportsDomainSubNav() {
  const pathname = usePathname();
  const t = useTranslations();

  return (
    <nav
      aria-label={t('admin_navigation.AdminNavigation.reportsNavigation')}
      className="border-b border-border bg-header-translucent backdrop-blur-md px-3 py-2.5 sm:px-6"
    >
      <div className="flex items-center gap-2 overflow-x-auto trainer-shell-scrollbar" role="navigation">
        {ADMIN_REPORT_NAV_ITEMS.map((item) => {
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
  );
}
