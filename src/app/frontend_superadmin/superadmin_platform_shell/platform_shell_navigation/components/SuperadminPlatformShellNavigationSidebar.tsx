// RESPONSIBILITY: Renders/orchestrates SuperadminPlatformShellNavigationSidebar within its owning Superadmin feature module; no direct backend implementation.
'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { Menu, Search, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

import SuperadminPlatformShellNavigationBrandIcon from '@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_navigation/components/SuperadminPlatformShellNavigationBrandIcon';
import SuperadminPlatformShellNavigationSidebarGroup from '@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_navigation/components/SuperadminPlatformShellNavigationSidebarGroup';
import '@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_navigation/components/SuperadminPlatformShellNavigationSidebar.css';
import { SUPERADMIN_PLATFORM_SHELL_NAVIGATION_ROUTES } from '@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_navigation/config/superadmin_platform_shell_navigation.url_config';
import { SUPERADMIN_NAV_GROUPS } from '@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_navigation/constants/superadmin_platform_shell_navigation_config.constants';

import type { SuperadminPlatformShellLayoutSidebarProps } from '@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_navigation/types/superadmin_platform_shell_navigation.types';

const DOMAIN_SEARCH_SUBPAGE_KEYS: Readonly<Record<string, readonly string[]>> = {
  '/frontend_superadmin/superadmin_analytics': ['navigation.items.reports', 'navigation.items.reports_cancellations', 'navigation.items.reports_health'],
  '/frontend_superadmin/superadmin_billing': ['navigation.items.plans', 'navigation.items.invoices', 'navigation.items.coupons', 'navigation.items.usage_meters'],
  '/frontend_superadmin/superadmin_affiliates': ['navigation.items.payout_history'],
  '/frontend_superadmin/superadmin_communication': ['navigation.items.broadcasts', 'navigation.items.messaging', 'navigation.items.notifications'],
  '/frontend_superadmin/superadmin_audit_compliance': ['navigation.items.compliance', 'navigation.items.global_audit'],
  '/frontend_superadmin/superadmin_platform_configuration': ['navigation.items.features', 'navigation.items.release_notes', 'navigation.items.integrations', 'navigation.items.settings', 'navigation.items.white_labeling'],
  '/frontend_superadmin/superadmin_system_ops': ['navigation.items.system_ops_overview', 'navigation.items.cache_management', 'navigation.items.infrastructure', 'navigation.items.backups', 'navigation.items.jobs', 'navigation.items.migrations'],
};

/** @description Renders the Superadmin role navigation shell and its responsive collapsed/mobile drawer states. @dependencies Consumes role-owned navigation configuration and semantic theme tokens. @edge-case Keeps navigation keyboard accessible in both expanded and collapsed modes. */
export default function SuperadminPlatformShellNavigationSidebar({
  isCollapsed,
  setIsCollapsed,
  isMobileOpen: controlledMobileOpen,
  setIsMobileOpen: controlledSetMobileOpen,
}: SuperadminPlatformShellLayoutSidebarProps) {
  const t = useTranslations('SuperadminPlatformShellLayoutStyles');
  const pathname = usePathname();
  const [internalMobileOpen, setInternalMobileOpen] = useState(false);
  const isMobileOpen = controlledMobileOpen ?? internalMobileOpen;
  const setIsMobileOpen = controlledSetMobileOpen ?? setInternalMobileOpen;

  const [isMobileViewport, setIsMobileViewport] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});
  const sidebarRef = useRef<HTMLElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const prevPathnameRef = useRef(pathname);

  useEffect(() => {
    const updateViewport = () => {
      const mobile = window.innerWidth < 768;
      setIsMobileViewport(mobile);
      if (!mobile) setIsMobileOpen(false);
    };
    updateViewport();
    window.addEventListener('resize', updateViewport);
    return () => window.removeEventListener('resize', updateViewport);
  }, [setIsMobileOpen]);

  useEffect(() => {
    const handleToggle = () => {
      if (window.innerWidth < 768) {
        setIsMobileOpen(!isMobileOpen);
      } else {
        setIsCollapsed(!isCollapsed);
      }
    };
    window.addEventListener('toggle-sidebar', handleToggle);
    return () => window.removeEventListener('toggle-sidebar', handleToggle);
  }, [isCollapsed, setIsCollapsed, isMobileOpen, setIsMobileOpen]);

  useEffect(() => {
    if (prevPathnameRef.current !== pathname) {
      prevPathnameRef.current = pathname;
      if (isMobileOpen) setIsMobileOpen(false);
    }
  }, [pathname, isMobileOpen, setIsMobileOpen]);

  useEffect(() => {
    if (!isMobileOpen) return;
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const first = sidebarRef.current?.querySelector<HTMLElement>('a[href], button:not([disabled]), input:not([disabled])');
    first?.focus();
    document.body.classList.add('overflow-hidden');

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setIsMobileOpen(false);
        document.getElementById('superadmin-sidebar-toggle')?.focus();
        return;
      }
      if (event.key !== 'Tab') return;
      const focusable = sidebarRef.current?.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:not([disabled])');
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
    if (!normalized) return SUPERADMIN_NAV_GROUPS;
    return SUPERADMIN_NAV_GROUPS
      .map((group) => ({
        ...group,
        items: group.items.filter((item) => {
          const primaryMatch = t(item.labelKey).toLowerCase().includes(normalized);
          if (primaryMatch) return true;
          const subKeys = DOMAIN_SEARCH_SUBPAGE_KEYS[item.href] ?? [];
          return subKeys.some((subKey) => t(subKey).toLowerCase().includes(normalized));
        }),
      }))
      .filter((group) => group.items.length > 0);
  }, [searchQuery, t]);

  const handleToggleGroup = useCallback((labelKey: string, nextExpanded: boolean) => {
    setExpandedGroups((previous) => ({ ...previous, [labelKey]: nextExpanded }));
  }, []);

  const handleNavigateItem = useCallback(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setIsMobileOpen(false);
    }
  }, [setIsMobileOpen]);

  const gymBrandText = t('ui.gymsmart_8e4d6efe');
  const hasGymSmartSplit = gymBrandText === 'GymSmart';
  const showLabel = !isCollapsed || isMobileOpen;

  return (
    <>
      {isMobileOpen && (
        <button
          type="button"
          aria-label={t('ui.close_sidebar')}
          className="superadmin-mobile-backdrop superadmin-mobile-backdrop-safe-area focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-all motion-safe:duration-base motion-safe:ease-in-out motion-safe:active:scale-95"
          onClick={() => setIsMobileOpen(false)}
          data-testid="superadmin_platform_shell_layout-superadminsidebar-interaction-layer-1"
        />
      )}

      <aside
        ref={sidebarRef}
        id="superadmin-sidebar"
        role={isMobileOpen ? 'dialog' : undefined}
        aria-label={t('ui.superadmin_sidebar_label')}
        aria-modal={isMobileOpen || undefined}
        aria-hidden={isMobileViewport && !isMobileOpen ? true : undefined}
        className={`superadmin-sidebar superadmin-sidebar-safe-area motion-safe:transition-all motion-safe:duration-base ${
          isCollapsed ? 'superadmin-sidebar-collapsed' : ''
        } ${isMobileOpen ? 'superadmin-sidebar-open' : ''}`}
      >
        <div className="h-16 flex items-center gap-2.5 px-3 border-b border-border bg-card shrink-0">
          <button
            type="button"
            onClick={isMobileOpen ? () => setIsMobileOpen(false) : () => setIsCollapsed(!isCollapsed)}
            aria-label={isMobileOpen ? t('ui.close_sidebar') : t('ui.toggle_sidebar_d4bbf74f')}
            className="min-w-11 min-h-11 inline-flex items-center justify-center rounded-xl text-text-secondary hover:text-text-primary hover:bg-surface-hover border border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring shrink-0 motion-safe:transition-all cursor-pointer"
            data-testid="SuperadminPlatformShellLayoutStyles-superadmin-sidebar-superadmin-sidebar-close"
          >
            {isMobileOpen ? <X size={18} strokeWidth={2} aria-hidden="true" /> : <Menu size={18} strokeWidth={2} aria-hidden="true" />}
          </button>

          {showLabel && (
            <Link
              href={SUPERADMIN_PLATFORM_SHELL_NAVIGATION_ROUTES.SUPERADMIN_PLATFORM_SHELL_NAVIGATION_DESTINATION_ROUTES.DASHBOARD}
              onClick={handleNavigateItem}
              className="flex items-center gap-2.5 min-w-0 flex-1 group no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded-lg"
            >
              <span
                className="w-9 h-9 rounded-xl bg-primary border border-border text-on-primary flex items-center justify-center shrink-0 shadow-card motion-safe:transition-transform motion-safe:duration-base group-hover:scale-105"
                aria-hidden="true"
              >
                <SuperadminPlatformShellNavigationBrandIcon className="w-5 h-5" />
              </span>
              <div className="whitespace-nowrap flex flex-col min-w-0 justify-center">
                <span className="flex items-center text-base leading-none tracking-tight truncate">
                  {hasGymSmartSplit ? (
                    <>
                      <span className="text-text-primary font-extrabold">Gym</span>
                      <span className="text-primary-text font-black">Smart</span>
                    </>
                  ) : (
                    <span className="text-text-primary font-extrabold">{gymBrandText}</span>
                  )}
                </span>
                <span className="text-xs font-bold uppercase tracking-wider text-primary-text leading-none mt-1.5 truncate">
                  {t('ui.superadmin_role')}
                </span>
              </div>
            </Link>
          )}
        </div>

        {showLabel && (
          <div className="px-3 py-3 border-b border-border shrink-0">
            <label htmlFor="superadmin-sidebar-search" className="sr-only">{t('ui.search_menu_97ecae35')}</label>
            <div className="relative">
              <Search size={18} strokeWidth={2} className="absolute start-3 top-1/2 -translate-y-1/2 text-primary-text pointer-events-none" aria-hidden="true" />
              <input
                ref={searchInputRef}
                id="superadmin-sidebar-search"
                type="search"
                aria-label={t('ui.search_menu_97ecae35')}
                placeholder={t('ui.search_menu_97ecae35')}
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                className="block w-full min-h-11 ps-9 pe-11 py-2 border border-border-input hover:border-border-focus rounded-xl bg-input text-sm text-text-primary placeholder:text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:border-border-focus motion-safe:transition-colors motion-safe:duration-base"
                data-testid="SuperadminPlatformShellLayoutStyles-superadmin-sidebar-layout-superadmin-sidebar-text"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label={t('ui.clear_menu_search')}
                  className="absolute end-0 top-1/2 -translate-y-1/2 min-h-11 min-w-11 inline-flex items-center justify-center rounded-md text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                >
                  <X size={18} strokeWidth={2} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        )}

        {isCollapsed && !isMobileOpen && (
          <div className="flex items-center justify-center px-2 py-3 border-b border-border shrink-0">
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setIsCollapsed(false);
                window.requestAnimationFrame(() => searchInputRef.current?.focus());
              }}
              aria-label={t('ui.search_menu_898fbc2a')}
              title={t('ui.search_menu_898fbc2a')}
              className="min-w-11 min-h-11 p-2 rounded-xl text-primary-text bg-primary-subtle border border-border hover:bg-surface-hover motion-safe:transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:duration-base motion-safe:active:scale-95 cursor-pointer"
              data-testid="SuperadminPlatformShellLayoutStyles-superadmin-sidebar-superadmin-sidebar-search-menu"
            >
              <Search size={18} strokeWidth={2} aria-hidden="true" />
            </button>
          </div>
        )}

        <nav
          className={`flex-1 overflow-y-auto py-3.5 ${showLabel ? 'px-2.5 space-y-4' : 'px-1.5 space-y-2.5'} superadmin-shell-scrollbar`}
          aria-label={t('ui.superadmin_sidebar_label')}
        >
          {filteredNavGroups.length === 0 ? (
            <p className="text-center py-4 text-sm text-text-secondary">{t('ui.no_matches_found_d132286c')}</p>
          ) : (
            filteredNavGroups.map((group, groupIndex) => (
              <SuperadminPlatformShellNavigationSidebarGroup
                key={group.labelKey}
                group={group}
                groupIndex={groupIndex}
                pathname={pathname}
                searchQuery={searchQuery}
                showLabel={showLabel}
                isExpanded={expandedGroups[group.labelKey] ?? true}
                onToggleGroup={handleToggleGroup}
                onNavigateItem={handleNavigateItem}
                translate={t}
              />
            ))
          )}
        </nav>

        <div className="shrink-0 border-t border-border bg-card px-3 py-2.5 flex items-center justify-between gap-2">
          {showLabel ? (
            <div className="flex items-center gap-2 min-w-0 text-xs text-text-secondary">
              <span className="w-2 h-2 rounded-full bg-success shrink-0" aria-hidden="true" />
              <span className="font-medium text-text-primary truncate">{t('ui.superadmin_workspace_status')}</span>
            </div>
          ) : (
            <div className="w-full flex justify-center" title={t('ui.superadmin_workspace_status')}>
              <span className="w-2.5 h-2.5 rounded-full bg-success" aria-hidden="true" />
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
