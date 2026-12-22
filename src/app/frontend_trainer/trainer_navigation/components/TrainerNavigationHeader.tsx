"use client";
// RESPONSIBILITY: Renders the fixed Trainer shell header: sidebar toggle, page title, theme toggle, notifications menu, profile menu, and logout confirmation modal.
import { useContext, useEffect, useId, useRef, useState } from 'react';

import type { KeyboardEvent as ReactKeyboardEvent } from 'react';

import { Building2, Menu } from 'lucide-react';
import { useTranslations } from 'next-intl';

import TrainerNavigationLogoutModal from '@/app/frontend_trainer/trainer_navigation/components/TrainerNavigationLogoutModal';
import TrainerNavigationNotificationsMenu from '@/app/frontend_trainer/trainer_navigation/components/TrainerNavigationNotificationsMenu';
import TrainerNavigationProfileMenu from '@/app/frontend_trainer/trainer_navigation/components/TrainerNavigationProfileMenu';
import { TrainerNavigationSocketContext } from '@/app/frontend_trainer/trainer_navigation/components/TrainerNavigationSocketProvider';
import TrainerNavigationTooltip from '@/app/frontend_trainer/trainer_navigation/components/TrainerNavigationTooltip';
import type {
  TrainerHeaderNotificationItem,
  TrainerNavigationHeaderProps,
} from '@/app/frontend_trainer/trainer_navigation/types/TrainerNavigationTypes';
import { ThemeToggle } from '@/components/ThemeToggle';
import { getUser, logout } from '@/lib/api';

function resolveGreetingKey(hour: number): string {
  if (hour < 0) return 'TEXT_GREETING_WELCOME';
  if (hour < 12) return 'TEXT_GREETING_MORNING';
  if (hour < 17) return 'TEXT_GREETING_AFTERNOON';
  if (hour < 21) return 'TEXT_GREETING_EVENING';
  return 'TEXT_GREETING_NIGHT';
}

function toHeaderNotification(payload: unknown): TrainerHeaderNotificationItem | null {
  if (!payload || typeof payload !== 'object') return null;
  const record = payload as Record<string, unknown>;
  if (typeof record.id !== 'string' || typeof record.title !== 'string') return null;
  const priority =
    record.priority === 'high' || record.priority === 'medium' ? record.priority : 'info';
  return {
    id: record.id,
    title: record.title,
    description: typeof record.description === 'string' ? record.description : '',
    time: typeof record.time === 'string' ? record.time : '',
    category: typeof record.category === 'string' ? record.category : '',
    priority,
    read: Boolean(record.read),
    branch: typeof record.branch === 'string' ? record.branch : '',
  };
}

/**
 * @description Owns the authenticated Trainer header presentation, navigation toggles, notification popover, and profile actions.
 * @dependencies Uses module-owned header subcomponents and approved global auth/theme primitives.
 * @edge-case Header actions remain accessible on mobile/touch viewports and recover cleanly without mock data.
 */
export default function TrainerNavigationHeader({
  title,
  subtitle,
  branchName,
  initialNotifications = [],
  isSidebarCollapsed,
  isMobileSidebarOpen,
  isMobileViewport,
  onToggleSidebar,
}: TrainerNavigationHeaderProps) {
  const t = useTranslations('TRAINER_SHELL');
  const socketContext = useContext(TrainerNavigationSocketContext);
  const [showProfile, setShowProfile] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [notifications, setNotifications] =
    useState<TrainerHeaderNotificationItem[]>(initialNotifications);

  const profileRef = useRef<HTMLDivElement>(null);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const notificationsRef = useRef<HTMLDivElement>(null);
  const profileTriggerRef = useRef<HTMLButtonElement>(null);
  const profileMenuId = useId();

  const [mounted, setMounted] = useState(false);
  const [hour, setHour] = useState<number>(-1);
  const user = getUser();
  const unreadCount = notifications.filter((item) => !item.read).length;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setMounted(true);
      setHour(new Date().getHours());
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!socketContext?.subscribe) return undefined;
    return socketContext.subscribe({
      path: '/',
      eventName: 'notification',
      listener: (payload) => {
        const nextItem = toHeaderNotification(payload);
        if (!nextItem) return;
        setNotifications((prev) =>
          prev.some((existing) => existing.id === nextItem.id) ? prev : [nextItem, ...prev],
        );
      },
    });
  }, [socketContext]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (profileRef.current && !profileRef.current.contains(target)) {
        setShowProfile(false);
      }
      if (notificationsRef.current && !notificationsRef.current.contains(target)) {
        setShowNotifications(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!showNotifications) return undefined;
    const handleNotifEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setShowNotifications(false);
      }
    };
    document.addEventListener('keydown', handleNotifEscape);
    return () => document.removeEventListener('keydown', handleNotifEscape);
  }, [showNotifications]);

  useEffect(() => {
    if (!showProfile) return undefined;
    profileMenuRef.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setShowProfile(false);
        profileTriggerRef.current?.focus();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [showProfile]);

  const handleProfileMenuKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const items = Array.from(
      profileMenuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [],
    );
    if (items.length === 0) return;
    const currentIndex = items.indexOf(document.activeElement as HTMLElement);
    let nextIndex: number | null = null;
    if (event.key === 'ArrowDown') {
      nextIndex = currentIndex < 0 ? 0 : (currentIndex + 1) % items.length;
    } else if (event.key === 'ArrowUp') {
      nextIndex = currentIndex < 0 ? items.length - 1 : (currentIndex - 1 + items.length) % items.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = items.length - 1;
    }
    if (nextIndex !== null) {
      event.preventDefault();
      items[nextIndex]?.focus();
    }
    if (event.key === 'Tab') setShowProfile(false);
  };

  const greeting = t(resolveGreetingKey(hour));
  const displayUserName = mounted ? user?.name || t('TEXT_TRAINER') : t('TEXT_TRAINER');
  const displayUserEmail = mounted ? user?.email || '' : '';
  const displayUserRole = mounted && user?.role ? user.role : t('TEXT_TRAINER');
  const userNameInitial = user?.name?.charAt(0)?.toUpperCase();

  return (
    <header
      className={`trainer-header ${isSidebarCollapsed ? 'trainer-header-collapsed' : 'trainer-header-expanded'} bg-header-translucent border-b border-border backdrop-blur-xl px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4 text-text-primary shadow-card motion-safe:transition-all motion-safe:duration-base`}
    >
      <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
        <button
          type="button"
          data-trainer-sidebar-toggle
          aria-label={t('TEXT_TOGGLE_NAVIGATION_SIDEBAR')}
          aria-controls="trainer-sidebar"
          aria-expanded={isMobileViewport ? isMobileSidebarOpen : !isSidebarCollapsed}
          title={t('TEXT_TOGGLE_NAVIGATION_SIDEBAR')}
          className="md:hidden min-w-11 min-h-11 shrink-0 inline-flex items-center justify-center text-primary-text bg-primary-subtle hover:bg-surface-hover rounded-xl border border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors motion-safe:duration-base motion-safe:active:scale-95 cursor-pointer"
          onClick={onToggleSidebar}
          data-testid="trainer_navigation-infrastructure-header_toggle"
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
            <TrainerNavigationTooltip content={title}>
              <h1 className="text-sm sm:text-base font-semibold tracking-tight text-text-primary truncate">
                {title}
              </h1>
            </TrainerNavigationTooltip>
            {branchName && (
              <span
                data-testid="trainer-header-branch-badge"
                className="hidden sm:inline-flex items-center rounded-md border border-border bg-info-bg px-2 py-0.5 text-xs font-semibold text-info-text shrink-0"
              >
                {branchName}
              </span>
            )}
          </div>
          {subtitle && (
            <TrainerNavigationTooltip content={subtitle}>
              <p className="hidden sm:block text-xs text-text-secondary mt-0.5 sm:ps-8 truncate">
                {subtitle}
              </p>
            </TrainerNavigationTooltip>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <ThemeToggle />
        <TrainerNavigationNotificationsMenu
          containerRef={notificationsRef}
          notifications={notifications}
          unreadCount={unreadCount}
          isOpen={showNotifications}
          onOpen={() => {
            setShowNotifications(true);
            setShowProfile(false);
          }}
          onClose={() => setShowNotifications(false)}
          onToggle={() => {
            setShowNotifications((prev) => !prev);
            setShowProfile(false);
          }}
          onMarkAllRead={() =>
            setNotifications((prev) => prev.map((item) => ({ ...item, read: true })))
          }
          onMarkRead={(id) =>
            setNotifications((prev) =>
              prev.map((item) => (item.id === id ? { ...item, read: true } : item)),
            )
          }
        />
        <TrainerNavigationProfileMenu
          containerRef={profileRef}
          menuRef={profileMenuRef}
          triggerRef={profileTriggerRef}
          menuId={profileMenuId}
          isOpen={showProfile}
          mounted={mounted}
          greeting={greeting}
          displayUserName={displayUserName}
          displayUserEmail={displayUserEmail}
          displayUserRole={displayUserRole}
          userNameInitial={userNameInitial}
          onOpen={() => {
            setShowProfile(true);
            setShowNotifications(false);
          }}
          onClose={() => setShowProfile(false)}
          onToggle={() => {
            setShowProfile((prev) => !prev);
            setShowNotifications(false);
          }}
          onMenuKeyDown={handleProfileMenuKeyDown}
          onRequestLogout={() => {
            setShowProfile(false);
            setShowLogoutModal(true);
          }}
        />
      </div>

      <TrainerNavigationLogoutModal
        isOpen={showLogoutModal}
        displayUserName={displayUserName}
        displayUserEmail={displayUserEmail}
        displayUserRole={displayUserRole}
        onCancel={() => setShowLogoutModal(false)}
        onConfirm={() => {
          setShowLogoutModal(false);
          logout();
        }}
      />
    </header>
  );
}
