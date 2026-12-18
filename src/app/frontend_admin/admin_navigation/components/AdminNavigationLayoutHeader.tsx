"use client";
// RESPONSIBILITY: Renders the persistent fixed Admin shell header with semantic tokens, command palette trigger, notifications shortcut, theme toggle, and profile menu.
// DATA FLOW: Next.js route/lifecycle or owning module entry → feature-local components/hooks/contracts → host integration boundary (admin_navigation/components/AdminNavigationLayoutHeader.tsx)

import { useTranslations } from 'next-intl';
import { Building2, CircleHelp, Menu, Search } from 'lucide-react';
import { ThemeToggle } from '@/components/ThemeToggle';
import type { AdminNavigationLayoutProps } from '@/app/frontend_admin/admin_navigation/types/AdminNavigationLayoutPropsTypes';
import AdminNavigationLayoutHeaderNotifications from '@/app/frontend_admin/admin_navigation/components/AdminNavigationLayoutHeaderNotifications';
import AdminNavigationLayoutHeaderProfile from '@/app/frontend_admin/admin_navigation/components/AdminNavigationLayoutHeaderProfile';
import { ADMIN_NAVIGATION_ROUTES } from '@/app/frontend_admin/admin_navigation/config/admin_navigation_shell.url_config';

export default function AdminNavigationLayoutHeader({
  headerContextSlot,
  isSidebarCollapsed = false,
}: Pick<AdminNavigationLayoutProps, 'headerContextSlot'> & { isSidebarCollapsed?: boolean }) {
  const t = useTranslations();

  return (
    <header
      data-admin-shell-header
      className={`fixed top-0 inset-x-0 ${isSidebarCollapsed ? 'md:start-15' : 'md:start-60'} z-30 h-16 bg-header-translucent backdrop-blur-md border-b border-border px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4 text-text-primary shadow-card motion-safe:transition-all motion-safe:duration-base`}
    >
      <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
        <button
          type="button"
          className="md:hidden min-h-11 min-w-11 shrink-0 inline-flex items-center justify-center text-primary-text bg-primary-subtle hover:bg-surface-hover rounded-xl border border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all motion-safe:duration-base motion-safe:active:scale-95"
          onClick={() => window.dispatchEvent(new Event('toggle-sidebar'))}
          aria-label={t('admin_navigation.AdminNavigationLayoutHeader.text_8b9b1bbd66')}
          data-testid="admin_navigation-admin-header-sidebar-toggle"
        >
          <Menu size={18} strokeWidth={2} aria-hidden="true" />
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="hidden sm:inline-flex items-center justify-center w-6 h-6 rounded-md border border-border bg-primary-subtle text-primary-text shrink-0 shadow-card"
              aria-hidden="true"
            >
              <Building2 size={14} strokeWidth={2.2} />
            </span>
            <span className="text-sm sm:text-base font-semibold tracking-tight text-text-primary truncate">
              {t('admin_navigation.AdminNavigationLayoutSidebar.text_3871a45480')}
            </span>
            <span className="hidden sm:inline-flex items-center rounded-md border border-border bg-info-bg px-2 py-0.5 text-xs font-semibold text-info-text shrink-0 shadow-card">
              {t('admin_navigation.AdminNavigationLayoutHeader.ownerHq')}
            </span>
          </div>
        </div>
      </div>
      <div className="flex min-w-0 shrink-0 items-center gap-1.5 sm:gap-2.5">
        <div className="hidden md:block">{headerContextSlot}</div>
        <button
          type="button"
          onClick={() => window.dispatchEvent(new Event('open-admin-command-palette'))}
          className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-xl border border-border bg-purple-bg text-purple-text hover:bg-surface-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all motion-safe:duration-base motion-safe:active:scale-95 shadow-card"
          aria-label={t('admin_navigation.AdminNavigationLayoutKeyboardShortcuts.openCommandPalette')}
          title={t('admin_navigation.AdminNavigationLayoutKeyboardShortcuts.openCommandPalette')}
          data-testid="admin_navigation-admin-header-command-palette-open"
        >
          <Search size={18} strokeWidth={2} aria-hidden="true" />
        </button>

        <AdminNavigationLayoutHeaderNotifications />

        <button
          type="button"
          onClick={() => window.dispatchEvent(new Event('open-admin-shortcut-help'))}
          className="hidden sm:inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-border bg-success-bg text-success-text hover:bg-surface-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all motion-safe:duration-base motion-safe:active:scale-95 shadow-card"
          aria-label={t('admin_navigation.AdminNavigationLayoutKeyboardShortcuts.showHelp')}
          title={t('admin_navigation.AdminNavigationLayoutKeyboardShortcuts.showHelp')}
          data-testid="admin_navigation-admin-header-shortcut-help-open"
        >
          <CircleHelp size={18} strokeWidth={2} aria-hidden="true" />
        </button>
        <ThemeToggle />
        <AdminNavigationLayoutHeaderProfile
          profileHref={ADMIN_NAVIGATION_ROUTES.profile}
          settingsHref={ADMIN_NAVIGATION_ROUTES.settings}
        />
      </div>
    </header>
  );
}
