'use client';
// RESPONSIBILITY: Renders the Superadmin profile trigger, dropdown menu, and centered logout modal using semantic design tokens.

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import { ChevronDown, LogOut, ShieldCheck, User } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';

import { logout } from '@/lib/api';
import { displayValue } from '@/lib/display_value';
import { usePermissions } from '@/lib/usePermissions';

import { SUPERADMIN_PLATFORM_SHELL_NAVIGATION_ROUTES } from '@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_navigation/config/superadmin_platform_shell_navigation.url_config';

function resolveGreetingKey(hour: number): string {
  if (hour < 0) return 'ui.greeting_welcome';
  if (hour < 12) return 'ui.greeting_morning';
  if (hour < 17) return 'ui.greeting_afternoon';
  if (hour < 21) return 'ui.greeting_evening';
  return 'ui.greeting_night';
}

/** Renders the Superadmin profile menu and confirmed logout modal without hardcoded dark/hex styling. */
export function SuperadminPlatformShellNavigationHeaderProfile() {
  const t = useTranslations('SuperadminPlatformShellLayoutStyles');
  const [showProfile, setShowProfile] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [hour, setHour] = useState<number>(-1);
  const profileRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const logoutDialogRef = useRef<HTMLDivElement>(null);
  const menuId = 'superadmin-profile-menu';
  const { user } = usePermissions();

  // EFFECT INTENT: Defer client-clock greeting evaluation until post-hydration to guarantee SSR/CSR parity.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setMounted(true);
      setHour(new Date().getHours());
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const greeting = t(resolveGreetingKey(hour));
  const displayUserName = displayValue(mounted ? user?.name : undefined);
  const displayUserEmail = displayValue(mounted ? user?.email : undefined);
  const displayUserRole = displayValue(mounted ? user?.role : undefined);
  const displayUserStatus = displayValue(undefined);
  const displayUserInitial = displayValue(mounted ? user?.name?.charAt(0)?.toUpperCase() : undefined);

  // EFFECT INTENT: Manage keyboard navigation (ArrowUp/ArrowDown/Home/End/Escape) inside the profile menu.
  useEffect(() => {
    if (!showProfile) return;
    const menu = profileRef.current?.querySelector<HTMLElement>('[role="menu"]');
    const getItems = () => Array.from(menu?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);
    getItems()[0]?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      const items = getItems();
      if (event.key === 'Escape') {
        event.preventDefault();
        setShowProfile(false);
        triggerRef.current?.focus();
        return;
      }
      if (!items.length) return;
      const activeIndex = items.indexOf(document.activeElement as HTMLElement);
      let nextIndex: number | undefined;
      if (event.key === 'ArrowDown') nextIndex = (activeIndex + 1 + items.length) % items.length;
      else if (event.key === 'ArrowUp') nextIndex = (activeIndex - 1 + items.length) % items.length;
      else if (event.key === 'Home') nextIndex = 0;
      else if (event.key === 'End') nextIndex = items.length - 1;
      if (nextIndex !== undefined) {
        event.preventDefault();
        items[nextIndex]?.focus();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [showProfile]);

  // EFFECT INTENT: Trap focus, lock body scroll, handle Escape dismissal, and restore trigger focus for the logout confirmation modal.
  // EFFECT DEPENDENCIES: Re-runs when showLogoutModal toggles.
  useEffect(() => {
    if (!showLogoutModal) return;
    const triggerEl = triggerRef.current;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusables = () => Array.from(logoutDialogRef.current?.querySelectorAll<HTMLElement>('button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])') ?? []);
    focusables()[0]?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setShowLogoutModal(false);
        return;
      }
      if (event.key !== 'Tab') return;
      const items = focusables();
      if (!items.length) return;
      const first = items[0]!;
      const last = items[items.length - 1]!;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
      triggerEl?.focus();
    };
  }, [showLogoutModal]);

  // EFFECT INTENT: Close profile dropdown when clicking outside the trigger/menu container.
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) setShowProfile(false);
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const securityHref = `${SUPERADMIN_PLATFORM_SHELL_NAVIGATION_ROUTES.SUPERADMIN_PLATFORM_SHELL_NAVIGATION_DESTINATION_ROUTES.ACCOUNT}/account_security`;

  return (
    <div
      className="relative"
      ref={profileRef}
      onMouseEnter={() => setShowProfile(true)}
      onMouseLeave={() => setShowProfile(false)}
    >
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setShowProfile((prev) => !prev)}
        className="flex min-h-11 items-center gap-2.5 px-2 sm:px-2.5 py-1.5 rounded-xl border border-border bg-card hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all motion-safe:duration-base cursor-pointer"
        aria-label={t('ui.profile_menu_36eb56ac')}
        aria-haspopup="menu"
        aria-expanded={showProfile}
        aria-controls={menuId}
        data-testid="SuperadminPlatformShellLayoutStyles-superadmin-header-profile-header-profile-profile-menu"
      >
        <span className="w-8 h-8 rounded-lg bg-primary text-on-primary flex items-center justify-center text-xs font-bold shrink-0 shadow-card" aria-hidden="true">
          {displayUserInitial}
        </span>
        <span className="hidden sm:flex flex-col items-start min-w-0 text-start">
          <span className="text-xs leading-none text-primary-text font-medium">{greeting}</span>
          <strong className="text-sm leading-tight font-semibold text-text-primary truncate max-w-28">{displayUserName}</strong>
        </span>
        <ChevronDown size={18} strokeWidth={2} className={`hidden sm:block text-text-secondary motion-safe:transition-transform ${showProfile ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>

      {showProfile ? (
        <div className="pt-2 absolute end-0 top-full z-40">
          <div
            id={menuId}
            role="menu"
            aria-label={t('ui.profile_menu_36eb56ac')}
            className="w-64 max-w-xs bg-popover backdrop-blur-2xl rounded-2xl shadow-dialog border border-border overflow-hidden p-2 space-y-1.5 text-text-primary"
          >
            <div className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl bg-primary-subtle border border-border">
              <div className="w-9 h-9 rounded-lg bg-primary text-on-primary flex items-center justify-center text-sm font-bold shrink-0 shadow-card" aria-hidden="true">
                {displayUserInitial}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-text-primary truncate">{displayUserName}</p>
                <p className="text-xs text-text-secondary truncate">{displayUserEmail}</p>
              </div>
            </div>

            <div className="px-2 py-1 space-y-1 text-xs border-b border-border pb-2">
              <div className="flex items-center justify-between">
                <span className="text-text-secondary">{t('ui.role_label')}</span>
                <span className="font-semibold text-primary-text">{displayUserRole}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-text-secondary">{t('ui.status_label')}</span>
                <span className="font-semibold text-text-secondary">{displayUserStatus}</span>
              </div>
            </div>

            <div className="space-y-1">
              <Link
                href={SUPERADMIN_PLATFORM_SHELL_NAVIGATION_ROUTES.SUPERADMIN_PLATFORM_SHELL_NAVIGATION_DESTINATION_ROUTES.PROFILE}
                role="menuitem"
                className="flex items-center gap-2 min-h-11 px-2.5 py-2 rounded-lg text-xs font-medium text-info-text hover:bg-surface-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                onClick={() => setShowProfile(false)}
                data-testid="SuperadminPlatformShellLayoutStyles-superadmin-header-profile-header-profile-my-profile"
              >
                <User size={18} strokeWidth={2} aria-hidden="true" />
                <span>{t('ui.my_profile_e8956174')}</span>
              </Link>
              <Link
                href={securityHref}
                role="menuitem"
                className="flex items-center gap-2 min-h-11 px-2.5 py-2 rounded-lg text-xs font-medium text-success-text hover:bg-surface-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                onClick={() => setShowProfile(false)}
              >
                <ShieldCheck size={18} strokeWidth={2} aria-hidden="true" />
                <span>{t('ui.security_menu_item')}</span>
              </Link>
            </div>

            <div className="border-t border-border pt-1.5">
              <button
                type="button"
                role="menuitem"
                className="w-full flex items-center gap-2 min-h-11 px-2.5 py-2 rounded-lg text-xs text-danger-text border border-danger bg-danger-bg hover:bg-surface-hover font-semibold motion-safe:transition-all motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                onClick={() => {
                  setShowProfile(false);
                  setShowLogoutModal(true);
                }}
                data-testid="SuperadminPlatformShellLayoutStyles-superadmin-header-profile-header-profile-log-out"
              >
                <LogOut size={18} strokeWidth={2} aria-hidden="true" />
                <span>{t('ui.log_out_4394c8d8')}</span>
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {showLogoutModal && typeof document !== 'undefined'
        ? createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="superadmin-logout-title"
              aria-describedby="superadmin-logout-desc"
              className="fixed inset-0 z-30 flex items-center justify-center p-4"
            >
              <div
                className="fixed inset-0 bg-overlay-backdrop backdrop-blur-md motion-safe:transition-opacity"
                onClick={() => setShowLogoutModal(false)}
                aria-hidden="true"
              />
              <div ref={logoutDialogRef} className="relative z-10 w-full max-w-sm rounded-2xl border border-danger bg-overlay p-6 text-text-primary shadow-dialog focus:outline-none">
                <div className="flex flex-col items-center text-center">
                  <div className="w-12 h-12 rounded-xl bg-danger-bg border border-danger text-danger-text flex items-center justify-center mb-3 shadow-card">
                    <LogOut size={18} strokeWidth={2} aria-hidden="true" />
                  </div>
                  <h2 id="superadmin-logout-title" className="text-text-primary text-lg font-bold text-center">
                    {t('ui.log_out_4394c8d8')}
                  </h2>
                  <p id="superadmin-logout-desc" className="text-text-secondary text-sm mt-1 text-center">
                    {t('ui.logout_confirm_prompt')}
                  </p>
                </div>

                <div className="my-4 rounded-xl bg-input border border-border p-3 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-primary text-on-primary flex items-center justify-center text-sm font-bold shrink-0" aria-hidden="true">
                    {displayUserInitial}
                  </div>
                  <div className="text-start flex-1 min-w-0">
                    <p className="text-xs font-semibold text-text-primary truncate">{displayUserName}</p>
                    <p className="text-xs text-text-secondary truncate">{displayUserEmail}</p>
                  </div>
                  <span className="text-xs font-bold uppercase text-warning-text bg-warning-bg border border-warning rounded px-1.5 py-0.5 shrink-0">
                    {displayUserRole}
                  </span>
                </div>

                <div className="mt-4 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setShowLogoutModal(false)}
                    className="min-h-11 border border-border rounded-xl px-4 py-2 text-sm font-medium text-text-secondary hover:bg-surface-hover hover:text-text-primary motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                  >
                    {t('ui.cancel_action')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowLogoutModal(false);
                      void logout();
                    }}
                    className="min-h-11 bg-danger text-on-danger rounded-xl px-4 py-2 text-sm font-semibold hover:brightness-95 motion-safe:transition-all motion-safe:duration-base cursor-pointer flex items-center gap-1.5 shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                  >
                    <LogOut size={18} strokeWidth={2} aria-hidden="true" />
                    <span>{t('ui.log_out_4394c8d8')}</span>
                  </button>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
