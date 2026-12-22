"use client";
// RESPONSIBILITY: Renders the header notifications bell trigger and zero-mock shortcut popover linking to Notifications Center.
import Link from 'next/link';
import { Bell, ChevronRight } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { ADMIN_NAVIGATION_ROUTES } from '@/app/frontend_admin/admin_navigation/config/admin_navigation_shell.url_config';

export default function AdminNavigationLayoutHeaderNotifications() {
  const t = useTranslations();
  const [showNotifications, setShowNotifications] = useState(false);
  const notificationsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (notificationsRef.current && !notificationsRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setShowNotifications(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const notificationsHref = ADMIN_NAVIGATION_ROUTES.notificationsCenter;

  return (
    <div
      ref={notificationsRef}
      className="relative"
      onMouseEnter={() => setShowNotifications(true)}
      onMouseLeave={() => setShowNotifications(false)}
    >
      <Link
        href={notificationsHref}
        aria-label={t('admin_navigation.AdminRouteHeaders.route_admin_notifications_title')}
        aria-expanded={showNotifications}
        aria-haspopup="true"
        title={t('admin_navigation.AdminRouteHeaders.route_admin_notifications_title')}
        onClick={(event) => {
          if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
            event.preventDefault();
            setShowNotifications((prev) => !prev);
          }
        }}
        className="relative min-h-11 min-w-11 inline-flex items-center justify-center rounded-xl border border-border bg-info-bg text-info-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all motion-safe:duration-base motion-safe:active:scale-95 shadow-card"
        data-testid="admin_navigation-admin-header-notifications-link"
      >
        <Bell size={18} strokeWidth={2} aria-hidden="true" />
      </Link>

      {showNotifications && (
        <div className="pt-2 absolute end-0 top-full z-40">
          <div
            role="region"
            aria-label={t('admin_navigation.AdminNavigationLayoutHeader.notificationsDropdownLabel')}
            className="w-80 max-w-xs rounded-2xl border border-border bg-popover backdrop-blur-2xl shadow-dialog overflow-hidden text-text-primary"
          >
            <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-border bg-surface-highlight">
              <span className="font-bold text-xs uppercase tracking-wider text-text-primary">
                {t('admin_navigation.AdminNavigationLayoutHeader.notificationsHeading')}
              </span>
              <span className="rounded-full bg-surface-highlight border border-border px-2 py-0.5 text-xs font-medium text-secondary">
                {t('admin_navigation.AdminNavigationLayoutHeader.notificationsCaughtUp')}
              </span>
            </div>

            <div className="p-4 text-center text-xs text-secondary">
              {t('admin_navigation.AdminNavigationLayoutHeader.notificationsEmptyHint')}
            </div>

            <div className="p-2 border-t border-border bg-card">
              <Link
                href={notificationsHref}
                onClick={() => setShowNotifications(false)}
                className="flex items-center justify-center gap-1.5 min-h-11 min-w-11 w-full px-3 py-2 text-xs font-semibold text-primary-text hover:bg-surface-hover rounded-xl motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <span>{t('admin_navigation.AdminNavigationLayoutHeader.viewAllNotifications')}</span>
                <ChevronRight size={18} strokeWidth={2} className="rtl:rotate-180" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
