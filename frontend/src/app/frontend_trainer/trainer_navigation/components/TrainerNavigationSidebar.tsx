"use client";
// RESPONSIBILITY: Renders the Trainer role navigation shell, including desktop collapse, mobile drawer, navigation search, focus management, and route-aware active state. No feature business data or API ownership.
import { useEffect, useMemo, useRef, useState } from 'react';

import { Menu, Search, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

import TrainerNavigationBrandIcon from '@/app/frontend_trainer/trainer_navigation/components/TrainerNavigationBrandIcon';
import '@/app/frontend_trainer/trainer_navigation/components/TrainerNavigationSidebar.css';
import TrainerNavigationSidebarGroup from '@/app/frontend_trainer/trainer_navigation/components/TrainerNavigationSidebarGroup';
import { TRAINER_NAVIGATION_GROUPS } from '@/app/frontend_trainer/trainer_navigation/config/TrainerNavigationConstants';
import { TRAINER_NAVIGATION_URL_CONFIG } from '@/app/frontend_trainer/trainer_navigation/config/trainer_navigation.url_config';
import type { TrainerNavigationSidebarProps } from '@/app/frontend_trainer/trainer_navigation/types/TrainerNavigationTypes';

/**
 * @description Owns Trainer role navigation presentation, search filtering, responsive drawer state, and focus handling.
 * @dependencies Consumes module-owned navigation metadata and zero-business URL contracts only.
 * @edge-case Preserves accessible focus trapping on mobile drawer open and restores focus on close.
 */
export default function TrainerNavigationSidebar({
  isCollapsed,
  setIsCollapsed,
  isMobileOpen,
  setIsMobileOpen,
}: TrainerNavigationSidebarProps) {
  const t = useTranslations('TRAINER_SHELL');
  const pathname = usePathname();
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});
  const sidebarRef = useRef<HTMLElement>(null);
  const prevPathnameRef = useRef(pathname);

  useEffect(() => {
    if (prevPathnameRef.current !== pathname) {
      prevPathnameRef.current = pathname;
      if (isMobileOpen) setIsMobileOpen(false);
    }
  }, [pathname, isMobileOpen, setIsMobileOpen]);

  useEffect(() => {
    if (!isMobileOpen) return;
    const previouslyFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const first = sidebarRef.current?.querySelector<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled])',
    );
    first?.focus();
    document.body.classList.add('overflow-hidden');
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setIsMobileOpen(false);
        document.querySelector<HTMLElement>('[data-trainer-sidebar-toggle]')?.focus();
        return;
      }
      if (event.key !== 'Tab') return;
      const focusable = sidebarRef.current?.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled])',
      );
      if (!focusable?.length) return;
      const firstFocusable = focusable[0]!;
      const lastFocusable = focusable[focusable.length - 1]!;
      if (event.shiftKey && document.activeElement === firstFocusable) {
        event.preventDefault();
        lastFocusable.focus();
      } else if (!event.shiftKey && document.activeElement === lastFocusable) {
        event.preventDefault();
        firstFocusable.focus();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.classList.remove('overflow-hidden');
      previouslyFocused?.focus();
    };
  }, [isMobileOpen, setIsMobileOpen]);

  const filteredNavGroups = useMemo(() => {
    const normalized = searchQuery.trim().toLowerCase();
    if (!normalized) return TRAINER_NAVIGATION_GROUPS;
    return TRAINER_NAVIGATION_GROUPS
      .map((group) => ({
        ...group,
        items: group.items.filter((item) => t(item.labelKey).toLowerCase().includes(normalized)),
      }))
      .filter((group) => group.items.length > 0);
  }, [searchQuery, t]);

  const gymBrandText = t('TEXT_GYMSMART');
  const hasGymSmartSplit = gymBrandText === 'GymSmart';
  const showExpandedBrand = !isCollapsed || isMobileOpen;
  const searching = searchQuery.trim().length > 0;

  return (
    <>
      {isMobileOpen && (
        <button
          type="button"
          aria-label={t('TEXT_CLOSE_NAVIGATION_SIDEBAR')}
          className="trainer-mobile-backdrop trainer-mobile-backdrop-safe-area focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-all motion-safe:duration-base motion-safe:ease-in-out motion-safe:active:scale-95"
          onClick={() => setIsMobileOpen(false)}
          data-testid="trainer_navigation-sidebar-backdrop"
        />
      )}
      <aside
        ref={sidebarRef}
        id="trainer-sidebar"
        role={isMobileOpen ? 'dialog' : undefined}
        aria-label={t('TEXT_TRAINER_NAVIGATION')}
        aria-modal={isMobileOpen || undefined}
        className={`trainer-sidebar trainer-sidebar-safe-area motion-safe:transition-all motion-safe:duration-base ${isCollapsed ? 'trainer-sidebar-collapsed' : ''} ${isMobileOpen ? 'trainer-sidebar-open' : ''}`}
      >
        <div className="h-16 flex items-center gap-2.5 px-3 border-b border-border bg-card shrink-0">
          <button
            type="button"
            onClick={isMobileOpen ? () => setIsMobileOpen(false) : () => setIsCollapsed(!isCollapsed)}
            aria-label={isMobileOpen ? t('TEXT_CLOSE_NAVIGATION_SIDEBAR') : t('TEXT_TOGGLE_NAVIGATION_SIDEBAR')}
            className="min-w-11 min-h-11 inline-flex items-center justify-center rounded-xl text-text-secondary hover:text-text-primary hover:bg-surface-hover border border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring shrink-0 motion-safe:transition-colors cursor-pointer"
            data-testid="trainer_navigation-sidebar-toggle"
          >
            {isMobileOpen ? (
              <X size={18} strokeWidth={2} aria-hidden="true" />
            ) : (
              <Menu size={18} strokeWidth={2} aria-hidden="true" />
            )}
          </button>
          {showExpandedBrand && (
            <Link
              href={TRAINER_NAVIGATION_URL_CONFIG.ROUTES.DASHBOARD}
              onClick={() => {
                if (typeof window !== 'undefined' && window.innerWidth < 768) setIsMobileOpen(false);
              }}
              className="min-h-11 flex items-center gap-2.5 min-w-0 flex-1 group no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded-lg"
            >
              <span
                className="trainer-sidebar-brand-mark w-9 h-9 rounded-xl border border-border flex items-center justify-center shrink-0 motion-safe:transition-transform motion-safe:duration-base group-hover:scale-105"
                aria-hidden="true"
              >
                <TrainerNavigationBrandIcon className="w-5 h-5" />
              </span>
              <div className="whitespace-nowrap flex flex-col min-w-0 justify-center">
                <span className="flex items-center text-base leading-none tracking-tight truncate">
                  {hasGymSmartSplit ? (
                    <>
                      <span className="text-text-primary font-extrabold">Gym</span>
                      <span className="trainer-sidebar-brand-accent font-black">Smart</span>
                    </>
                  ) : (
                    <span className="text-text-primary font-extrabold">{gymBrandText}</span>
                  )}
                </span>
                <span className="text-xs font-bold uppercase tracking-wider text-primary-text leading-none mt-1 truncate">
                  {t('TEXT_TRAINER')}
                </span>
              </div>
            </Link>
          )}
        </div>

        {showExpandedBrand ? (
          <div className="px-3 py-2.5 border-b border-border shrink-0">
            <label htmlFor="trainer-sidebar-search" className="sr-only">
              {t('TEXT_SEARCH_MENU')}
            </label>
            <div className="relative">
              <Search
                size={15}
                className="absolute start-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none"
                aria-hidden="true"
                strokeWidth={2.2}
              />
              <input
                id="trainer-sidebar-search"
                type="search"
                placeholder={t('TEXT_SEARCH_MENU')}
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                className="block w-full min-h-11 ps-9 pe-11 py-1.5 border border-border hover:border-border-input rounded-xl bg-input text-sm text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors motion-safe:duration-base"
                data-testid="trainer_navigation-sidebar-search"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label={t('TEXT_CLEAR_MENU_SEARCH')}
                  className="absolute end-0 top-1/2 -translate-y-1/2 min-w-11 min-h-11 inline-flex items-center justify-center rounded-md text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                >
                  <X size={14} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-center px-2 py-2.5 border-b border-border shrink-0">
            <button
              type="button"
              onClick={() => setIsCollapsed(false)}
              aria-label={t('TEXT_SEARCH_MENU')}
              title={t('TEXT_SEARCH_MENU')}
              className="min-w-11 min-h-11 w-11 h-11 inline-flex items-center justify-center rounded-xl text-text-secondary hover:text-text-primary bg-card border border-border hover:bg-surface-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
              data-testid="trainer_navigation-sidebar-expand_search"
            >
              <Search size={17} aria-hidden="true" strokeWidth={2} />
            </button>
          </div>
        )}

        <nav
          className={`flex-1 overflow-y-auto py-3 ${showExpandedBrand ? 'px-2.5 space-y-3' : 'px-1.5 space-y-2'} trainer-shell-scrollbar`}
          aria-label={t('TEXT_TRAINER_NAVIGATION')}
        >
          {filteredNavGroups.length === 0 ? (
            <p className="text-center py-6 text-xs text-text-secondary">{t('TEXT_NO_MATCHES_FOUND')}</p>
          ) : (
            filteredNavGroups.map((group, groupIndex) => (
              <TrainerNavigationSidebarGroup
                key={group.groupKey}
                group={group}
                groupIndex={groupIndex}
                pathname={pathname}
                showLabel={showExpandedBrand}
                isExpanded={expandedGroups[group.groupKey] ?? true}
                searching={searching}
                onToggleGroup={(key, currentlyVisible) =>
                  setExpandedGroups((prev) => ({ ...prev, [key]: !currentlyVisible }))
                }
                onNavigateItem={() => {
                  if (typeof window !== 'undefined' && window.innerWidth < 768) {
                    setIsMobileOpen(false);
                  }
                }}
              />
            ))
          )}
        </nav>

        <div className="shrink-0 border-t border-border bg-card px-3 py-2.5 flex items-center justify-between gap-2">
          {showExpandedBrand ? (
            <div className="flex items-center gap-2 min-w-0 text-xs text-text-secondary">
              <span className="w-2 h-2 rounded-full bg-success shrink-0" aria-hidden="true" />
              <span className="font-medium text-text-primary truncate">
                {t('TEXT_TRAINER_WORKSPACE')}
              </span>
            </div>
          ) : (
            <div className="w-full flex justify-center" title={t('TEXT_TRAINER_WORKSPACE')}>
              <span className="w-2.5 h-2.5 rounded-full bg-success" aria-hidden="true" />
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
