"use client";
// RESPONSIBILITY: Renders Admin shell profile trigger and dropdown menu with semantic tokens, i18n, and keyboard accessibility.

import { useTranslations } from 'next-intl';
import { useState, useRef, useEffect, useId, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { ChevronDown, LogOut, Settings, User } from 'lucide-react';
import Link from 'next/link';
import { logout } from '@/lib/api';
import { usePermissions } from '@/lib/usePermissions';
import AdminNavigationLayoutLogoutModal from '@/app/frontend_admin/admin_navigation/components/AdminNavigationLayoutLogoutModal';
import type { AdminNavigationLayoutHeaderProfileProps } from '@/app/frontend_admin/admin_navigation/types/AdminNavigationLayoutHeaderProfilePropsTypes';

function getGreetingKey(hour: number) {
  if (hour < 0) return 'welcomeGreeting';
  if (hour < 12) return 'morningGreeting';
  if (hour < 17) return 'afternoonGreeting';
  if (hour < 21) return 'eveningGreeting';
  return 'nightGreeting';
}

export default function AdminNavigationLayoutHeaderProfile({ profileHref, settingsHref }: AdminNavigationLayoutHeaderProfileProps) {
  const t = useTranslations();
  const [showProfile, setShowProfile] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [hour, setHour] = useState<number>(-1);
  const profileRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const { user } = usePermissions();

  useEffect(() => {
    const timer = window.setTimeout(() => { setMounted(true); setHour(new Date().getHours()); }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!showProfile) return;
    menuRef.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
  }, [showProfile]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) setShowProfile(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (showLogoutModal) { event.preventDefault(); setShowLogoutModal(false); return; }
      if (!showProfile) return;
      event.preventDefault();
      setShowProfile(false);
      triggerRef.current?.focus();
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => { document.removeEventListener('mousedown', handleClickOutside); document.removeEventListener('keydown', handleKeyDown); };
  }, [showProfile, showLogoutModal]);

  const closeMenu = () => setShowProfile(false);
  const handleTriggerKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    setShowProfile(true);
  };

  const handleMenuKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Tab') { closeMenu(); return; }
    const items = Array.from(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);
    if (!items.length) return;
    const currentIndex = items.indexOf(document.activeElement as HTMLElement);
    let nextIndex: number | undefined;
    if (event.key === 'ArrowDown') nextIndex = (currentIndex + 1 + items.length) % items.length;
    else if (event.key === 'ArrowUp') nextIndex = (currentIndex - 1 + items.length) % items.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = items.length - 1;
    if (nextIndex !== undefined) { event.preventDefault(); items[nextIndex]?.focus(); }
  };

  const displayName = mounted ? (user?.name ?? t('admin_navigation.AdminNavigationLayoutHeaderProfile.unknownUser')) : t('admin_navigation.AdminNavigationLayoutHeaderProfile.unknownUser');
  const displayEmail = mounted ? (user?.email ?? '') : '';
  const displayRole = mounted && user?.role ? user.role : t('admin_navigation.AdminNavigationLayoutHeaderProfile.defaultRole');
  const initial = mounted ? (user?.name?.charAt(0)?.toUpperCase() ?? 'A') : 'A';
  const greetingKey = getGreetingKey(hour);

  return (
    <div className="relative" ref={profileRef} onMouseEnter={() => setShowProfile(true)} onMouseLeave={() => setShowProfile(false)}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setShowProfile((value) => !value)}
        onKeyDown={handleTriggerKeyDown}
        className="min-h-11 min-w-11 flex items-center gap-2.5 px-2 sm:px-2.5 py-1.5 rounded-xl border border-border bg-surface-highlight hover:bg-surface-hover cursor-pointer motion-safe:transition-all motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:active:scale-95"
        aria-label={t('admin_navigation.AdminNavigationLayoutHeaderProfile.text_45a612f7ef')}
        aria-haspopup="menu"
        aria-expanded={showProfile}
        aria-controls={menuId}
        data-testid="admin_navigation-admin-header-profile-control"
      >
        <span className="w-8 h-8 rounded-lg bg-primary text-on-primary flex items-center justify-center text-xs font-bold shrink-0 shadow-card" aria-hidden="true">{initial}</span>
        <span className="hidden sm:flex flex-col items-start min-w-0 text-start">
          <span className="text-xs leading-none text-warning-text font-medium">{t(`admin_navigation.AdminNavigationLayoutHeaderProfile.${greetingKey}`)}</span>
          <strong className="text-xs leading-tight font-semibold text-text-primary truncate max-w-28">{displayName}</strong>
        </span>
        <ChevronDown size={18} strokeWidth={2} className={`hidden sm:block text-secondary motion-safe:transition-transform ${showProfile ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>

      {showProfile && (
        <div className="pt-2 absolute end-0 top-full z-40">
          <div ref={menuRef} id={menuId} role="menu" onKeyDown={handleMenuKeyDown} aria-label={t('admin_navigation.AdminNavigationLayoutHeaderProfile.text_45a612f7ef')} className="w-64 max-w-xs bg-popover backdrop-blur-2xl rounded-2xl shadow-dialog border border-border overflow-hidden p-2 space-y-1.5 text-text-primary">
            <div className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl bg-primary-subtle border border-border">
              <div className="w-9 h-9 rounded-lg bg-primary text-on-primary flex items-center justify-center text-sm font-bold shrink-0 shadow-card" aria-hidden="true">{initial}</div>
              <div className="min-w-0 flex-1 text-start">
                <p className="text-xs font-bold text-text-primary truncate">{displayName}</p>
                <p className="text-xs text-secondary truncate">{displayEmail || displayRole}</p>
              </div>
            </div>

            <div className="px-2 py-1 space-y-1 text-xs border-b border-border pb-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-secondary">{t('admin_navigation.AdminNavigationLayoutHeaderProfile.roleLabel')}</span>
                <span className="font-semibold text-warning-text uppercase">{displayRole}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-secondary">{t('admin_navigation.AdminNavigationLayoutHeaderProfile.statusLabel')}</span>
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-semibold border border-border bg-success-bg text-success-text">
                  <span className="w-1.5 h-1.5 rounded-full bg-success" aria-hidden="true" />
                  {t('admin_navigation.AdminNavigationLayoutHeaderProfile.onlineStatus')}
                </span>
              </div>
            </div>

            <div className="space-y-1">
              <Link role="menuitem" tabIndex={-1} href={profileHref} onClick={closeMenu} className="min-h-11 min-w-11 flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-medium text-info-text hover:bg-surface-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:bg-surface-hover" data-testid="admin_navigation-admin-header-profile-control-2">
                <User size={18} aria-hidden="true" strokeWidth={2} />
                {t('admin_navigation.AdminNavigationLayoutHeaderProfile.text_9ba8d391c5')}
              </Link>
              <Link role="menuitem" tabIndex={-1} href={settingsHref} onClick={closeMenu} className="min-h-11 min-w-11 flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-medium text-success-text hover:bg-surface-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:bg-surface-hover" data-testid="admin_navigation-admin-header-profile-control-3">
                <Settings size={18} aria-hidden="true" strokeWidth={2} />
                {t('admin_navigation.AdminNavigationLayoutHeaderProfile.text_c7f73bb54d')}
              </Link>
            </div>

            <div className="border-t border-border pt-1.5">
              <button type="button" role="menuitem" tabIndex={-1} className="w-full flex min-h-11 min-w-11 items-center gap-2 px-2.5 py-2 rounded-lg text-xs text-danger-text border border-border bg-danger-bg hover:bg-surface-hover font-semibold motion-safe:transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:active:scale-95 cursor-pointer" onClick={() => { setShowProfile(false); setShowLogoutModal(true); }} data-testid="admin_navigation-admin-header-profile-control-4">
                <LogOut size={18} aria-hidden="true" strokeWidth={2} />
                {t('admin_navigation.AdminNavigationLayoutHeaderProfile.text_6e78c91f5a')}
              </button>
            </div>
          </div>
        </div>
      )}

      <AdminNavigationLayoutLogoutModal
        isOpen={showLogoutModal}
        onClose={() => setShowLogoutModal(false)}
        onConfirmLogout={() => { setShowLogoutModal(false); logout(); }}
        initial={initial}
        displayName={displayName}
        displayEmail={displayEmail}
        displayRole={displayRole}
      />
    </div>
  );
}
