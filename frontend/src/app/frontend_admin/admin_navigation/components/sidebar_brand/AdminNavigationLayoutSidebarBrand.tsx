"use client";
// RESPONSIBILITY: Renders the Admin sidebar brand mark and two-tone GymSmart wordmark using semantic tokens.

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import AdminNavigationBrandIcon from '@/app/frontend_admin/admin_navigation/components/AdminNavigationBrandIcon';
import { ADMIN_NAVIGATION_ROUTES } from '@/app/frontend_admin/admin_navigation/config/admin_navigation_shell.url_config';
import type { AdminNavigationLayoutSidebarBrandProps } from '@/app/frontend_admin/admin_navigation/types/AdminNavigationLayoutSidebarPropsTypes';

export default function AdminNavigationLayoutSidebarBrand({
  isCollapsed,
  isMobileOpen,
}: AdminNavigationLayoutSidebarBrandProps) {
  const t = useTranslations();
  const showBrandText = !isCollapsed || isMobileOpen;
  const brandTitle = t('admin_navigation.AdminNavigationLayoutSidebar.text_3871a45480');
  const hasGymSmartSplit = brandTitle === 'GymSmart';

  if (!showBrandText) return null;

  return (
    <Link
      href={ADMIN_NAVIGATION_ROUTES.dashboardOverview}
      className="flex items-center gap-2.5 min-w-0 min-h-11 flex-1 group no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded-lg"
    >
      <span
        className="w-9 h-9 rounded-xl bg-primary border border-border text-on-primary flex items-center justify-center shrink-0 shadow-card motion-safe:transition-transform motion-safe:duration-base group-hover:scale-105"
        aria-hidden="true"
      >
        <AdminNavigationBrandIcon className="w-5 h-5" />
      </span>
      <div className="whitespace-nowrap flex flex-col min-w-0 justify-center">
        <span className="flex items-center text-base leading-none tracking-tight truncate">
          {hasGymSmartSplit ? (
            <>
              <span className="text-text-primary font-extrabold">Gym</span>
              <span className="text-primary-text font-black">Smart</span>
            </>
          ) : (
            <span className="text-text-primary font-extrabold">{brandTitle}</span>
          )}
        </span>
        <span
          className="text-xs font-bold uppercase tracking-widest text-primary-text leading-none mt-1 truncate"
          data-testid="admin_navigation-adminlayout-status-1"
        >
          {t('admin_navigation.AdminNavigationLayoutSidebar.text_b31bc5e6ee')}
        </span>
      </div>
    </Link>
  );
}
