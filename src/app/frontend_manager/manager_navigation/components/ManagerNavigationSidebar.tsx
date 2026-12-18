// RESPONSIBILITY: Renders ManagerNavigationSidebar's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useMemo, useRef, useState } from 'react';
import { Menu, Search, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { usePermissions } from '@/lib/usePermissions';

import { useManagerInfrastructureMounted } from '@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureMounted';

import ManagerNavigationBrandIcon from '@/app/frontend_manager/manager_navigation/components/ManagerNavigationBrandIcon';
import '@/app/frontend_manager/manager_navigation/components/ManagerNavigationSidebar.css';
import ManagerNavigationSidebarNavigation from '@/app/frontend_manager/manager_navigation/components/ManagerNavigationSidebarNavigation';
import { MANAGER_DEFAULT_HOME, MANAGER_NAV_GROUPS } from '@/app/frontend_manager/manager_navigation/constants/ManagerNavigationConfig';
import { useManagerNavigationSidebarDrawer } from '@/app/frontend_manager/manager_navigation/hooks/useManagerNavigationSidebarDrawer';
import type { ManagerNavigationSidebarProps } from '@/app/frontend_manager/manager_navigation/types/ManagerNavigationLayoutTypes';

function findActiveCollapsibleGroupKey(pathname: string): string | undefined {
  return MANAGER_NAV_GROUPS.find(
    (group) =>
      group.collapsible
      && group.items.some((item) => {
        const path = item.href.split('?')[0];
        return pathname === path || pathname.startsWith(`${path}/`);
      }),
  )?.groupKey;
}

/** @description Renders the ManagerNavigationSidebar component with 15 domain groups using semantic theme tokens. */
export default function ManagerNavigationSidebar({
  isCollapsed,
  setIsCollapsed,
  isMobileOpen: controlledMobileOpen,
  setIsMobileOpen: setControlledMobileOpen,
}: ManagerNavigationSidebarProps) {
  const t = useTranslations('MANAGER_SHELL');

  const pathname = usePathname();
  const [internalMobileOpen, setInternalMobileOpen] = useState(false);
  const isMobileOpen = controlledMobileOpen ?? internalMobileOpen;
  const setIsMobileOpen = setControlledMobileOpen ?? setInternalMobileOpen;
  const mounted = useManagerInfrastructureMounted();
  const [searchQuery, setSearchQuery] = useState('');
  const [prevPathname, setPrevPathname] = useState(pathname);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>(() => {
    const initialKey = findActiveCollapsibleGroupKey(pathname);
    return initialKey ? { [initialKey]: true } : {};
  });

  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    const activeKey = findActiveCollapsibleGroupKey(pathname);
    if (activeKey && expandedGroups[activeKey] === undefined) {
      setExpandedGroups((current) => ({ ...current, [activeKey]: true }));
    }
  }

  const asideRef = useRef<HTMLElement | null>(null);
  const { user } = usePermissions();
  const isMobileViewport = useManagerNavigationSidebarDrawer({
    asideRef,
    pathname,
    isCollapsed,
    setIsCollapsed,
    isMobileOpen,
    setIsMobileOpen,
  });

  const translatedNavGroups = useMemo(() => MANAGER_NAV_GROUPS.map((group) => ({
    ...group,
    translatedGroup: t(group.groupKey),
    items: group.items.map((item) => ({ ...item, translatedLabel: t(item.labelKey) })),
  })), [t]);

  const filteredNavGroups = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLocaleLowerCase();
    if (!normalizedQuery) return translatedNavGroups;
    return translatedNavGroups
      .map((group) => {
        const groupMatches = group.translatedGroup.toLocaleLowerCase().includes(normalizedQuery)
          || (group.domainHref ?? '').toLocaleLowerCase().includes(normalizedQuery);
        return {
          ...group,
          items: groupMatches ? group.items : group.items.filter((item) =>
            item.translatedLabel.toLocaleLowerCase().includes(normalizedQuery)
            || item.href.toLocaleLowerCase().includes(normalizedQuery),
          ),
        };
      })
      .filter((group) => group.items.length > 0);
  }, [searchQuery, translatedNavGroups]);

  const toggleGroup = (groupKey: string, activeGroup = false) => {
    setExpandedGroups((current) => {
      const isCurrentlyExpanded = current[groupKey] ?? activeGroup;
      return { ...current, [groupKey]: !isCurrentlyExpanded };
    });
  };

  const gymBrandText = t('COPY_GYMSMART');
  const hasGymSmartSplit = gymBrandText === 'GymSmart';
  const showFull = !isCollapsed || isMobileOpen;

  return (
    <>
      {isMobileOpen && (
        <button
          type="button"
          aria-label={t('COPY_CLOSE_NAVIGATION_MENU')}
          data-testid="manager_navigation-layout-backdrop-mobile-sidebar"
          tabIndex={-1}
          className="manager-mobile-backdrop manager-mobile-backdrop-safe-area focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-opacity motion-safe:duration-base motion-safe:ease-in-out motion-safe:active:scale-95"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      <aside
        ref={asideRef}
        id="manager-sidebar"
        role={isMobileOpen ? 'dialog' : undefined}
        aria-modal={isMobileOpen || undefined}
        aria-label={t('COPY_MANAGER_NAVIGATION')}
        aria-hidden={isMobileViewport && !isMobileOpen}
        inert={isMobileViewport && !isMobileOpen}
        className={`manager-sidebar manager-sidebar-safe-area motion-safe:transition-transform motion-safe:duration-base ${isCollapsed ? 'manager-sidebar-collapsed' : ''} ${isMobileOpen ? 'manager-sidebar-open' : ''}`}
      >
        <div className="flex h-16 shrink-0 items-center gap-2.5 border-b border-border bg-card px-3">
          <button
            type="button"
            onClick={isMobileOpen ? () => setIsMobileOpen(false) : () => setIsCollapsed(!isCollapsed)}
            aria-label={isMobileOpen ? t('COPY_CLOSE_NAVIGATION_MENU') : t('COPY_TOGGLE_SIDEBAR')}
            data-testid={isMobileOpen ? 'manager-sidebar-close' : 'manager_navigation-sidebar-toggle'}
            className="inline-flex h-11 min-h-11 w-11 min-w-11 shrink-0 items-center justify-center rounded-xl border border-border text-text-secondary hover:border-border-focus hover:bg-surface-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors cursor-pointer"
          >
            {isMobileOpen ? <X size={18} strokeWidth={2} aria-hidden="true" /> : <Menu size={18} strokeWidth={2} aria-hidden="true" />}
          </button>

          {showFull && (
            <Link
              href={MANAGER_DEFAULT_HOME}
              scroll={false}
              onClick={() => { if (typeof window !== 'undefined' && window.innerWidth < 768) setIsMobileOpen(false); }}
              className="group flex min-w-0 flex-1 items-center gap-2.5 rounded-lg no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-primary text-on-primary shadow-card motion-safe:transition-transform motion-safe:duration-base group-hover:scale-105"
                aria-hidden="true"
              >
                <ManagerNavigationBrandIcon className="h-[19px] w-[19px]" />
              </span>
              <div className="flex min-w-0 flex-col justify-center whitespace-nowrap">
                <span className="flex items-center truncate text-[17px] leading-none tracking-tight">
                  {hasGymSmartSplit ? (
                    <>
                      <span className="font-extrabold text-text-primary">Gym</span>
                      <span className="font-black text-primary-text">Smart</span>
                    </>
                  ) : (
                    <span className="font-extrabold text-text-primary">{gymBrandText}</span>
                  )}
                </span>
                <span className="mt-1.5 truncate text-[10px] font-bold uppercase tracking-[0.14em] leading-none text-primary-text">
                  {t('COPY_MANAGER_PORTAL')}
                </span>
              </div>
            </Link>
          )}
        </div>

        {showFull && (
          <div className="shrink-0 border-b border-border px-3 py-3">
            <div className="relative">
              <Search size={16} strokeWidth={2.2} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-primary-text" aria-hidden="true" />
              <input
                data-testid="manager_navigation-layout-input-text"
                type="text"
                aria-label={t('COPY_SEARCH_MANAGER_NAVIGATION')}
                placeholder={t('COPY_SEARCH_MENU_2')}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="block min-h-11 w-full rounded-xl border border-border bg-input py-2 pe-10 ps-9 text-sm text-text-primary placeholder:text-text-secondary hover:border-border-focus focus-visible:border-border-focus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors motion-safe:duration-base"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label={t('COPY_CLEAR_MENU_SEARCH')}
                  className="absolute end-1 top-1/2 inline-flex min-h-9 min-w-9 -translate-y-1/2 items-center justify-center rounded-md p-1 text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                >
                  <X size={14} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        )}

        {isCollapsed && !isMobileOpen && (
          <div className="flex shrink-0 items-center justify-center border-b border-border px-2 py-3">
            <button
              data-testid="manager_navigation-layout-button-close"
              onClick={() => setIsCollapsed(false)}
              aria-label={t('COPY_TOGGLE_SIDEBAR')}
              title={t('COPY_SEARCH_MENU_2')}
              type="button"
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-primary/30 bg-primary-subtle p-2 text-primary-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors motion-safe:duration-base motion-safe:active:scale-95 cursor-pointer"
            >
              <Search size={18} strokeWidth={2} aria-hidden="true" />
            </button>
          </div>
        )}

        <ManagerNavigationSidebarNavigation
          groups={filteredNavGroups}
          pathname={pathname}
          isCollapsed={isCollapsed}
          isMobileOpen={isMobileOpen}
          searchQuery={searchQuery}
          expandedGroups={expandedGroups}
          onToggleGroup={toggleGroup}
          onNavigate={() => { if (typeof window !== 'undefined' && window.innerWidth < 768) setIsMobileOpen(false); }}
        />

        <div className={`flex shrink-0 items-center border-t border-border bg-card px-3 py-3 ${showFull ? 'gap-2.5' : 'justify-center'}`}>
          <div className="flex h-9 w-9 min-w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-xs font-bold text-on-primary shadow-card" aria-hidden="true">
            {mounted ? (user?.name?.charAt(0)?.toUpperCase() || 'M') : 'M'}
          </div>
          {showFull && (
            <div className="min-w-0 flex-1 overflow-hidden whitespace-nowrap">
              <div className="truncate text-xs font-semibold text-text-primary">{mounted ? (user?.name || t('TEXT_MANAGER_USER')) : t('TEXT_MANAGER_USER')}</div>
              <div className="truncate text-[10px] font-medium text-primary-text">{mounted ? (user?.role || t('TEXT_GYM_MANAGER')) : t('TEXT_GYM_MANAGER')}</div>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
