'use client';
// RESPONSIBILITY: Renders the single persistent fixed Superadmin shell header with notifications navigation trigger, theme toggle, and profile dropdown.
import { Suspense, useEffect, useRef, useState } from 'react';

import { Bell, Building2, ChevronRight, Menu } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';

import { ThemeToggle } from '@/components/ThemeToggle';

import { SuperadminPlatformShellNavigationHeaderProfile } from '@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_navigation/components/SuperadminPlatformShellNavigationHeaderProfile';
import { SUPERADMIN_PLATFORM_SHELL_NAVIGATION_ROUTES } from '@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_navigation/config/superadmin_platform_shell_navigation.url_config';

import type { SuperadminPlatformShellLayoutHeaderProps } from '@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_navigation/types/superadmin_platform_shell_navigation.types';

function SuperadminHeaderTitle() {
  const t = useTranslations('SuperadminPlatformShellLayoutStyles');

  return (
    <div className="min-w-0 flex-1">
      <div className="flex items-center gap-2 min-w-0">
        <span className="hidden sm:inline-flex items-center justify-center w-7 h-7 rounded-md border border-border bg-primary-subtle text-primary-text shrink-0 shadow-card" aria-hidden="true">
          <Building2 size={18} strokeWidth={2} />
        </span>
        <span className="text-sm sm:text-base font-semibold tracking-tight text-text-primary truncate">{t('ui.gymsmart_8e4d6efe')}</span>
        <span className="hidden sm:inline-flex items-center rounded-md border border-border bg-info-bg px-2 py-0.5 text-xs font-semibold text-info-text shrink-0">
          {t('ui.platform_hq_badge')}
        </span>
      </div>
    </div>
  );
}

/** Renders the persistent fixed Superadmin shell header with semantic theme tokens and zero hardcoded mock notifications. */
export default function SuperadminPlatformShellNavigationHeader({
  isSidebarCollapsed = false,
  isMobileSidebarOpen = false,
  isMobileViewport = false,
  onToggleSidebar,
}: SuperadminPlatformShellLayoutHeaderProps = {}) {
  const t = useTranslations('SuperadminPlatformShellLayoutStyles');
  const [showNotifications, setShowNotifications] = useState(false);
  const notificationsRef = useRef<HTMLDivElement>(null);
  const notificationsTriggerRef = useRef<HTMLAnchorElement>(null);

  // EFFECT INTENT: Close the notifications shortcut popover cleanly on outside pointer press or Escape and restore focus if inside.
  // EFFECT DEPENDENCIES: Empty array registers once for the header lifetime and cleans up on unmount.
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (notificationsRef.current && !notificationsRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      const focusInside = Boolean(notificationsRef.current?.contains(document.activeElement));
      setShowNotifications(false);
      if (focusInside) notificationsTriggerRef.current?.focus();
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleToggle = () => {
    if (onToggleSidebar) {
      onToggleSidebar();
    } else {
      window.dispatchEvent(new Event('toggle-sidebar'));
    }
  };

  const notificationsHref =
    SUPERADMIN_PLATFORM_SHELL_NAVIGATION_ROUTES.SUPERADMIN_PLATFORM_SHELL_NAVIGATION_DESTINATION_ROUTES.COMMUNICATION_NOTIFICATIONS;

  return (
    <header
      className={`superadmin-header ${isSidebarCollapsed ? 'superadmin-header-collapsed' : 'superadmin-header-expanded'} bg-header-translucent border-b border-border backdrop-blur-xl px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4 text-text-primary shadow-card motion-safe:transition-all motion-safe:duration-base`}
    >
      <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
        <button
          type="button"
          className="md:hidden min-w-11 min-h-11 shrink-0 inline-flex items-center justify-center text-primary-text bg-primary-subtle hover:bg-surface-hover rounded-xl border border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all motion-safe:duration-base motion-safe:active:scale-95 cursor-pointer"
          onClick={handleToggle}
          id="superadmin-sidebar-toggle"
          aria-label={t('ui.toggle_sidebar_d4bbf74f')}
          aria-controls="superadmin-sidebar"
          aria-expanded={isMobileViewport ? isMobileSidebarOpen : !isSidebarCollapsed}
          data-testid="SuperadminPlatformShellLayoutStyles-superadmin-header-superadmin-header-toggle-sidebar"
        >
          <Menu size={18} strokeWidth={2} aria-hidden="true" />
        </button>
        <Suspense fallback={<div className="min-w-0 h-10 flex-1" />}>
          <SuperadminHeaderTitle />
        </Suspense>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <ThemeToggle />

        <div
          ref={notificationsRef}
          className="relative"
          onMouseEnter={() => setShowNotifications(true)}
          onMouseLeave={() => setShowNotifications(false)}
        >
          <Link
            ref={notificationsTriggerRef}
            href={notificationsHref}
            aria-label={t('ui.open_notifications')}
            aria-expanded={showNotifications}
            onClick={(event) => {
              if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
                event.preventDefault();
                setShowNotifications((prev) => !prev);
              }
            }}
            className="relative min-w-11 min-h-11 inline-flex items-center justify-center rounded-xl border border-border bg-info-bg text-info-text hover:bg-surface-hover motion-safe:transition-all motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring shadow-card"
          >
            <Bell size={18} strokeWidth={2} aria-hidden="true" />
          </Link>

          {showNotifications ? (
            <div className="pt-2 absolute end-0 top-full z-40">
              <div
                role="region"
                aria-label={t('ui.notifications_dropdown')}
                className="w-80 max-w-xs rounded-2xl border border-border bg-popover backdrop-blur-2xl shadow-dialog overflow-hidden text-text-primary"
              >
                <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-surface-highlight">
                  <span className="font-bold text-xs uppercase tracking-wider text-text-primary">{t('ui.notifications_heading')}</span>
                </div>

                <div className="p-4 text-center text-xs text-text-secondary">
                  {t('ui.notifications_all_caught_up')}
                </div>

                <div className="p-2 border-t border-border bg-card">
                  <Link
                    href={notificationsHref}
                    onClick={() => setShowNotifications(false)}
                    className="flex items-center justify-center gap-1.5 min-h-11 w-full px-3 py-2 text-xs font-semibold text-primary-text hover:bg-surface-hover rounded-xl motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                  >
                    <span>{t('ui.notifications_view_all')}</span>
                    <ChevronRight size={18} strokeWidth={2} aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          ) : null}
        </div>

        <SuperadminPlatformShellNavigationHeaderProfile />
      </div>
    </header>
  );
}
