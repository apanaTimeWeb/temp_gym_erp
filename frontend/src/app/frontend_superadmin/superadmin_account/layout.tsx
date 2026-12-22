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

function SuperadminAccountSecondaryNav() {
  const t = useTranslations('superadmin_account_profile');
  const pathname = usePathname();
  const isProfile =
    pathname.endsWith('/account_profile_overview') || pathname === '/frontend_superadmin/superadmin_account';
  const isSecurity = pathname.endsWith('/account_security');
  return (
    <nav
      aria-label={t('ui.personal_information')}
      className={NAV_CLASS}
      data-testid="superadmin-domain-secondary-navigation-account"
    >
      <Link
        href="/frontend_superadmin/superadmin_account/account_profile_overview"
        aria-current={isProfile ? 'page' : undefined}
        className={`${LINK_BASE} ${isProfile ? LINK_ACTIVE : LINK_IDLE}`}
      >
        {t('ui.personal_information')}
      </Link>
      <Link
        href="/frontend_superadmin/superadmin_account/account_security"
        aria-current={isSecurity ? 'page' : undefined}
        className={`${LINK_BASE} ${isSecurity ? LINK_ACTIVE : LINK_IDLE}`}
      >
        {t('ui.security')}
      </Link>
    </nav>
  );
}

/** Secondary navigation for the account domain; all items remain inside the owning domain. */
export default function Layout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <>
      <Suspense fallback={<nav aria-hidden="true" className="mb-5 flex w-full rounded-2xl border border-border bg-card p-1.5 min-h-14" />}>
        <SuperadminAccountSecondaryNav />
      </Suspense>
      {children}
    </>
  );
}
