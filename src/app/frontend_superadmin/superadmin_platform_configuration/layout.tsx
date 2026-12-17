'use client';

import { Suspense } from 'react';

import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

import type { ReactNode } from 'react';

const NAVIGATION_ITEMS = [
  {
    labelKey: 'navigation.items.features',
    href: '/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management',
  },
  {
    labelKey: 'navigation.items.features',
    featureLabel: 'ui.release_notes_6cba0c4',
    href: '/frontend_superadmin/superadmin_platform_configuration/platform_configuration_release_notes',
  },
  {
    labelKey: 'navigation.items.integrations',
    href: '/frontend_superadmin/superadmin_platform_configuration/platform_configuration_integrations_management',
  },
  {
    labelKey: 'navigation.items.settings',
    href: '/frontend_superadmin/superadmin_platform_configuration/platform_configuration_settings_general',
  },
  {
    labelKey: 'navigation.items.white_labeling',
    href: '/frontend_superadmin/superadmin_platform_configuration/platform_configuration_white_labeling_settings',
  },
] as const;

const LINK_BASE =
  'flex min-h-11 items-center whitespace-nowrap rounded-xl border px-4 py-2 text-xs sm:text-sm font-medium motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring';
const LINK_ACTIVE = 'border-primary bg-primary-subtle text-primary-text font-semibold shadow-card';
const LINK_IDLE = 'border-transparent text-text-secondary hover:bg-surface-hover hover:text-text-primary';

function SuperadminPlatformConfigurationSecondaryNav() {
  const pathname = usePathname();
  const t = useTranslations('SuperadminPlatformShellLayoutStyles');
  const featureT = useTranslations('superadmin_platform_configuration_features');
  return (
    <nav
      aria-label={t('navigation.domain_sections')}
      className="mb-5 flex w-full items-center gap-1.5 overflow-x-auto rounded-2xl border border-border bg-card p-1.5 shadow-card"
      data-testid="superadmin-domain-secondary-navigation-platform-configuration"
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

/** Secondary navigation for the platform-configuration domain; all items remain inside the owning domain. */
export default function SuperadminPlatformConfigurationDomainLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <>
      <Suspense fallback={<nav aria-hidden="true" className="mb-5 flex w-full rounded-2xl border border-border bg-card p-1.5 min-h-14" />}>
        <SuperadminPlatformConfigurationSecondaryNav />
      </Suspense>
      {children}
    </>
  );
}
