// RESPONSIBILITY: Renders ManagerNavigationHeader with sidebar toggle, gym & optional branch badge, quick command/scanner links, theme toggle, notifications menu, profile menu, and logout modal.
'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { Building2, Command, Menu, QrCode, Search } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { ThemeToggle } from '@/components/ui/theme_toggle/ThemeToggle';
import { logout } from '@/lib/api';
import { usePermissions } from '@/lib/usePermissions';

import { ManagerEnvConfig } from '@/app/frontend_manager/manager_infrastructure/constants/ManagerInfrastructureEnvConfig';
import { useManagerInfrastructureMounted } from '@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureMounted';

import ManagerNavigationHeaderLogoutModal from '@/app/frontend_manager/manager_navigation/components/ManagerNavigationHeaderLogoutModal';
import ManagerNavigationHeaderNotificationsMenu from '@/app/frontend_manager/manager_navigation/components/ManagerNavigationHeaderNotificationsMenu';
import ManagerNavigationHeaderProfileMenu from '@/app/frontend_manager/manager_navigation/components/ManagerNavigationHeaderProfileMenu';
import { MANAGER_HEADER_NAVIGATION } from '@/app/frontend_manager/manager_navigation/constants/ManagerNavigationHeaderNavigationConfig';
import type { ManagerNavigationHeaderProps } from '@/app/frontend_manager/manager_navigation/types/ManagerNavigationLayoutTypes';

export default function ManagerNavigationHeader({
  branchName,
  notifications = [],
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
  isSidebarCollapsed = false,
  isMobileSidebarOpen = false,
  isMobileViewport = false,
  onToggleSidebar,
  onOpenCommandPalette,
}: ManagerNavigationHeaderProps) {
  const t = useTranslations('MANAGER_SHELL');
  const router = useRouter();
  const mounted = useManagerInfrastructureMounted();
  const { user } = usePermissions();

  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [localReadIds, setLocalReadIds] = useState<string[]>([]);
  const [hour, setHour] = useState<number>(-1);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setHour(new Date().getHours());
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const resolvedNotifications = useMemo(() => {
    if (notifications.length === 0 || localReadIds.length === 0) return notifications;
    return notifications.map((item) => (localReadIds.includes(item.id) ? { ...item, read: true } : item));
  }, [notifications, localReadIds]);

  const greeting =
    hour < 0
      ? t('GREETING_WELCOME')
      : hour < 12
        ? t('GREETING_MORNING')
        : hour < 17
          ? t('GREETING_AFTERNOON')
          : hour < 21
            ? t('GREETING_EVENING')
            : t('GREETING_NIGHT');

  const displayUserName = mounted ? (user?.name || t('TEXT_MANAGER_DEFAULT_NAME')) : t('TEXT_MANAGER_DEFAULT_NAME');
  const displayUserEmail = mounted ? (user?.email || '') : '';
  const displayUserRole = mounted && user?.role ? user.role : t('TEXT_GYM_MANAGER');

  const handleToggleSidebar = () => {
    if (onToggleSidebar) {
      onToggleSidebar();
      return;
    }
    window.dispatchEvent(new Event('toggle-sidebar'));
  };

  const handleMarkNotificationRead = (id: string) => {
    setLocalReadIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    onMarkNotificationRead?.(id);
  };

  const handleMarkAllNotificationsRead = () => {
    setLocalReadIds((prev) => Array.from(new Set([...prev, ...notifications.map((item) => item.id)])));
    onMarkAllNotificationsRead?.();
  };

  return (
    <header
      className={`manager-header ${isSidebarCollapsed ? 'manager-header-collapsed' : 'manager-header-expanded'} flex items-center justify-between gap-2 sm:gap-4 border-b border-border bg-header-translucent px-3 sm:px-6 text-text-primary shadow-card backdrop-blur-xl motion-safe:transition-colors motion-safe:duration-base`}
    >
      <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
        <button
          data-testid="manager_navigation-header-button-sidebar-toggle"
          aria-label={t('COPY_TOGGLE_SIDEBAR')}
          aria-controls="manager-sidebar"
          aria-expanded={isMobileViewport ? isMobileSidebarOpen : !isSidebarCollapsed}
          className="md:hidden inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-xl border border-primary/35 bg-primary-subtle text-primary-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors motion-safe:duration-base motion-safe:active:scale-95 cursor-pointer"
          onClick={handleToggleSidebar}
          type="button"
        >
          <Menu size={18} strokeWidth={2} aria-hidden="true" />
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-center gap-2">
            <span className="hidden h-6 w-6 shrink-0 items-center justify-center rounded-md border border-primary/35 bg-primary-subtle text-primary-text shadow-card sm:inline-flex" aria-hidden="true">
              <Building2 size={13} strokeWidth={2.2} />
            </span>
            <span className="truncate text-sm sm:text-[15px] font-semibold tracking-tight text-text-primary">
              {ManagerEnvConfig.gymName}
            </span>
            {branchName && (
              <span
                data-testid="manager-header-branch-badge"
                className="inline-flex shrink-0 items-center rounded-md border border-pay-upi-text/30 bg-pay-upi-bg px-2.5 py-0.5 text-xs font-semibold text-pay-upi-text shadow-card"
              >
                {branchName}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
        <button
          type="button"
          data-testid="manager_navigation-header-button-command-palette"
          aria-label={t('COMMAND_PALETTE_OPEN_BUTTON')}
          onClick={onOpenCommandPalette}
          className="hidden md:inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-card px-3 text-xs font-medium text-text-secondary hover:border-border-focus hover:bg-surface-hover hover:text-text-primary motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
        >
          <Search size={15} strokeWidth={2.2} className="text-primary-text" aria-hidden="true" />
          <span className="hidden xl:inline">{t('COMMAND_PALETTE_OPEN_BUTTON')}</span>
          <span className="inline-flex items-center gap-0.5 rounded-md border border-border bg-page px-1.5 py-0.5 text-[11px] text-text-secondary">
            <Command size={11} strokeWidth={2} aria-hidden="true" />
            {t('SHORTCUT_KEY_COMMAND_PALETTE')}
          </span>
        </button>

        <button
          data-testid="manager_navigation-header-button-scanner"
          onClick={() => router.push(MANAGER_HEADER_NAVIGATION.scanner)}
          aria-label={t('COPY_OPEN_QR_SCANNER_KIOSK_MODE')}
          title={t('COPY_SCANNER')}
          type="button"
          className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-xl border border-success/30 bg-success-bg px-2.5 text-success-text hover:bg-surface-hover hover:text-text-primary motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
        >
          <QrCode size={17} strokeWidth={2} aria-hidden="true" />
          <span className="hidden text-xs font-semibold xl:inline">{t('COPY_SCANNER')}</span>
        </button>

        <ThemeToggle />

        <ManagerNavigationHeaderNotificationsMenu
          notifications={resolvedNotifications}
          onMarkRead={handleMarkNotificationRead}
          onMarkAllRead={handleMarkAllNotificationsRead}
        />

        <ManagerNavigationHeaderProfileMenu
          greeting={greeting}
          displayUserName={displayUserName}
          displayUserEmail={displayUserEmail}
          displayUserRole={displayUserRole}
          onRequestLogout={() => setShowLogoutModal(true)}
        />
      </div>

      <ManagerNavigationHeaderLogoutModal
        isOpen={showLogoutModal}
        displayUserName={displayUserName}
        displayUserEmail={displayUserEmail}
        displayUserRole={displayUserRole}
        onClose={() => setShowLogoutModal(false)}
        onConfirmLogout={() => {
          setShowLogoutModal(false);
          logout();
        }}
      />
    </header>
  );
}
