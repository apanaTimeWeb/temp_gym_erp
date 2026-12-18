// RESPONSIBILITY: Renders the accessible Manager profile button, role/status metadata, settings links, and logout trigger menu.
'use client';

import Link from 'next/link';
import { useEffect, useId, useRef, useState } from 'react';
import { ChevronDown, LogOut, Settings, User } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { MANAGER_HEADER_NAVIGATION } from '@/app/frontend_manager/manager_navigation/constants/ManagerNavigationHeaderNavigationConfig';

interface ManagerNavigationHeaderProfileMenuProps {
  greeting: string;
  displayUserName: string;
  displayUserEmail: string;
  displayUserRole: string;
  onRequestLogout: () => void;
}

export default function ManagerNavigationHeaderProfileMenu({
  greeting,
  displayUserName,
  displayUserEmail,
  displayUserRole,
  onRequestLogout,
}: ManagerNavigationHeaderProfileMenuProps) {
  const t = useTranslations('MANAGER_SHELL');
  const [isOpen, setIsOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);
  const profileMenuId = useId();

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && isOpen) {
        event.preventDefault();
        setIsOpen(false);
        profileRef.current?.querySelector<HTMLButtonElement>('button')?.focus();
        return;
      }
      if (isOpen && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
        const items = Array.from(profileRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);
        if (!items.length) return;
        event.preventDefault();
        const index = items.indexOf(document.activeElement as HTMLElement);
        items[event.key === 'ArrowDown' ? (index + 1) % items.length : (index - 1 + items.length) % items.length]?.focus();
      }
    }
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (profileRef.current && !profileRef.current.contains(target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const initial = displayUserName.charAt(0).toUpperCase() || 'M';

  return (
    <div
      className="relative"
      ref={profileRef}
      onMouseEnter={() => setIsOpen(true)}
      onMouseLeave={() => setIsOpen(false)}
    >
      <button
        data-testid="manager_navigation-header-button-profile"
        onClick={() => setIsOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={profileMenuId}
        aria-label={t('COPY_TOGGLE_PROFILE_MENU')}
        type="button"
        className="min-h-11 flex items-center gap-2 rounded-xl border border-border bg-card px-2 sm:px-2.5 py-1.5 hover:border-border-focus hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors motion-safe:duration-base cursor-pointer"
      >
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-xs font-bold text-on-primary shadow-card" aria-hidden="true">
          {initial}
        </span>
        <span className="hidden min-w-0 flex-col items-start text-start sm:flex">
          <span className="text-[11px] font-medium leading-none text-primary-text">{greeting}</span>
          <strong className="max-w-28 truncate text-[13px] font-semibold leading-tight text-text-primary">{displayUserName}</strong>
        </span>
        <ChevronDown size={13} className={`hidden shrink-0 text-text-secondary motion-safe:transition-transform sm:block ${isOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>

      {isOpen && (
        <div className="manager-header-dropdown absolute end-0 top-full z-30 pt-2">
          <div
            id={profileMenuId}
            role="menu"
            aria-label={t('COPY_TOGGLE_PROFILE_MENU')}
            className="w-64 max-w-[calc(100vw-1.5rem)] space-y-1.5 overflow-hidden rounded-2xl border border-border bg-popover p-2 text-text-primary shadow-popover"
          >
            <div className="flex items-center gap-2.5 rounded-xl border border-border bg-primary-subtle px-2.5 py-2">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary text-sm font-bold text-on-primary shadow-card" aria-hidden="true">
                {initial}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-bold text-text-primary">{displayUserName}</p>
                <p className="truncate text-[11px] text-text-secondary">{displayUserEmail || displayUserRole}</p>
              </div>
            </div>

            <div className="space-y-1 border-b border-border px-2 py-1 pb-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-text-secondary">{t('TEXT_ROLE_LABEL')}</span>
                <span className="font-semibold text-primary-text">{displayUserRole}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-text-secondary">{t('TEXT_STATUS_LABEL')}</span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-success/30 bg-success-bg px-2 py-0.5 text-[10px] font-semibold text-success-text">
                  <span className="h-1.5 w-1.5 rounded-full bg-success" aria-hidden="true" />
                  {t('TEXT_STATUS_ONLINE')}
                </span>
              </div>
            </div>

            <div className="space-y-1">
              <Link
                data-testid="manager_navigation-header-link-profile"
                href={MANAGER_HEADER_NAVIGATION.profile}
                role="menuitem"
                className="flex min-h-11 items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-info-text hover:bg-surface-hover hover:text-text-primary motion-safe:transition-colors focus-visible:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                onClick={() => setIsOpen(false)}
              >
                <User size={15} strokeWidth={2} aria-hidden="true" />
                {t('COPY_MY_PROFILE')}
              </Link>
              <Link
                data-testid="manager_navigation-header-link-settings"
                href={MANAGER_HEADER_NAVIGATION.settings}
                role="menuitem"
                className="flex min-h-11 items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-success-text hover:bg-surface-hover hover:text-text-primary motion-safe:transition-colors focus-visible:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                onClick={() => setIsOpen(false)}
              >
                <Settings size={15} strokeWidth={2} aria-hidden="true" />
                {t('COPY_SETTINGS')}
              </Link>
            </div>

            <div className="border-t border-border pt-1.5">
              <button
                data-testid="manager_navigation-header-button-logout"
                role="menuitem"
                className="min-h-11 flex w-full items-center gap-2 rounded-lg border border-danger/30 bg-danger-bg px-2.5 py-2 text-xs font-semibold text-danger-text hover:bg-danger hover:text-on-danger motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                onClick={() => {
                  setIsOpen(false);
                  onRequestLogout();
                }}
                type="button"
              >
                <LogOut size={15} strokeWidth={2} aria-hidden="true" />
                {t('COPY_LOG_OUT')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
