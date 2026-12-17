'use client';

import { Suspense } from 'react';

import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

import type { ReactNode } from 'react';

const NAV_CLASS =
  'mb-5 flex w-full items-center gap-1.5 overflow-x-auto rounded-2xl border border-border bg-card p-1.5 shadow-card';
const LINK_BASE =
  'inline-flex min-h-11 items-center whitespace-nowrap rounded-xl border px-4 py-2 text-xs sm:text-sm font-medium motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring';
const LINK_ACTIVE = 'border-primary bg-primary-subtle text-primary-text font-semibold shadow-card';
const LINK_IDLE = 'border-transparent text-text-secondary hover:bg-surface-hover hover:text-text-primary';

function SuperadminAffiliatesSecondaryNav() {
  const t = useTranslations('superadmin_affiliates');
  const pathname = usePathname();
  const isAffiliates =
    pathname.endsWith('/affiliates_management') || pathname === '/frontend_superadmin/superadmin_affiliates';
  const isPayouts = pathname.endsWith('/affiliates_payout_history');
  return (
    <nav
      aria-label={t('ui.affiliates_list_f2da5c6')}
      className={NAV_CLASS}
      data-testid="superadmin-domain-secondary-navigation-affiliates"
    >
      <Link
        href="/frontend_superadmin/superadmin_affiliates/affiliates_management"
        aria-current={isAffiliates ? 'page' : undefined}
        className={`${LINK_BASE} ${isAffiliates ? LINK_ACTIVE : LINK_IDLE}`}
      >
        {t('ui.affiliates_list_f2da5c6')}
      </Link>
      <Link
        href="/frontend_superadmin/superadmin_affiliates/affiliates_payout_history"
        aria-current={isPayouts ? 'page' : undefined}
        className={`${LINK_BASE} ${isPayouts ? LINK_ACTIVE : LINK_IDLE}`}
      >
        {t('ui.payout_history_625c04c')}
      </Link>
    </nav>
  );
}

/** Secondary navigation for the affiliates domain; all items remain inside the owning domain. */
export default function Layout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <>
      <Suspense fallback={<nav aria-hidden="true" className="mb-5 flex w-full rounded-2xl border border-border bg-card p-1.5 min-h-14" />}>
        <SuperadminAffiliatesSecondaryNav />
      </Suspense>
      {children}
    </>
  );
}
