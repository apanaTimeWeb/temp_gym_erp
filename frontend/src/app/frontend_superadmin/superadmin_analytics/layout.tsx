'use client';

import { Suspense } from 'react';

import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

import type { ReactNode } from 'react';

const NAVIGATION_ITEMS = [
  { labelKey: 'navigation.items.analytics', href: '/frontend_superadmin/superadmin_analytics/analytics_dashboard' },
  { labelKey: 'navigation.items.reports', href: '/frontend_superadmin/superadmin_analytics/analytics_reports_center' },
  {
    labelKey: 'navigation.items.reports',
    featureLabel: 'ui.reports_tab_cancellations',
    href: '/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations',
  },
  {
    labelKey: 'navigation.items.reports',
    featureLabel: 'ui.reports_tab_health',
    href: '/frontend_superadmin/superadmin_analytics/analytics_reports_health',
  },
] as const;

const LINK_BASE =
  'flex min-h-11 items-center whitespace-nowrap rounded-xl border px-4 py-2 text-xs sm:text-sm font-medium motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring';
const LINK_ACTIVE = 'border-primary bg-primary-subtle text-primary-text font-semibold shadow-card';
const LINK_IDLE = 'border-transparent text-text-secondary hover:bg-surface-hover hover:text-text-primary';

function SuperadminAnalyticsSecondaryNav() {
  const pathname = usePathname();
  const t = useTranslations('SuperadminPlatformShellLayoutStyles');
  const featureT = useTranslations('superadmin_analytics_reports');
  return (
    <nav
      aria-label={t('navigation.domain_sections')}
      className="mb-5 flex w-full items-center gap-1.5 overflow-x-auto rounded-2xl border border-border bg-card p-1.5 shadow-card"
      data-testid="superadmin-domain-secondary-navigation-analytics"
    >
      {NAVIGATION_ITEMS.map((item) => {
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? 'page' : undefined}
            className={`${LINK_BASE} ${active ? LINK_ACTIVE : LINK_IDLE}`}
          >
            {'featureLabel' in item ? featureT(item.featureLabel) : t(item.labelKey)}
          </Link>
        );
      })}
    </nav>
  );
}

/** Secondary navigation for the analytics domain; all items remain inside the owning domain. */
export default function SuperadminAnalyticsDomainLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <>
      <Suspense fallback={<nav aria-hidden="true" className="mb-5 flex w-full rounded-2xl border border-border bg-card p-1.5 min-h-14" />}>
        <SuperadminAnalyticsSecondaryNav />
      </Suspense>
      {children}
    </>
  );
}
