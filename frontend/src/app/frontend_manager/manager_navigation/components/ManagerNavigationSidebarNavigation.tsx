// RESPONSIBILITY: Renders the accessible Manager sidebar destinations and expandable groups using semantic design-system tokens.
'use client';

import Link from 'next/link';
import { ChevronDown } from 'lucide-react';
import { useTranslations } from 'next-intl';
import {
  DEFAULT_MANAGER_NAV_COLOR,
  MANAGER_NAV_GROUP_COLORS,
  MANAGER_NAV_ITEM_COLORS,
} from '@/app/frontend_manager/manager_navigation/config/ManagerNavigationSidebarColors';
import type { ManagerNavigationTranslatedGroup } from '@/app/frontend_manager/manager_navigation/types/ManagerNavigationConfigTypes';

type Props = {
  groups: ManagerNavigationTranslatedGroup[];
  pathname: string;
  isCollapsed: boolean;
  isMobileOpen: boolean;
  searchQuery: string;
  expandedGroups: Record<string, boolean>;
  onToggleGroup: (groupKey: string, activeGroup?: boolean) => void;
  onNavigate?: () => void;
};

export default function ManagerNavigationSidebarNavigation({
  groups,
  pathname,
  isCollapsed,
  isMobileOpen,
  searchQuery,
  expandedGroups,
  onToggleGroup,
  onNavigate,
}: Props) {
  const t = useTranslations('MANAGER_SHELL');
  const showLabel = !isCollapsed || isMobileOpen;

  return (
    <nav
      aria-label={t('COPY_MANAGER_NAVIGATION')}
      className={`min-h-0 flex-1 overflow-y-auto overscroll-contain manager-sidebar-nav-scroll py-3.5 ${showLabel ? 'px-2.5 space-y-3' : 'px-1.5 space-y-2.5'} manager-shell-scrollbar`}
    >
      {groups.length === 0 ? (
        <div className="py-4 text-center text-sm text-text-secondary" role="status">{t('COPY_NO_MATCHES_FOUND')}</div>
      ) : groups.map((group, groupIndex) => {
        const activeGroup = group.items.some((item) => {
          const itemPath = item.href.split('?')[0] || item.href;
          return pathname === itemPath || (itemPath !== '/' && pathname.startsWith(`${itemPath}/`));
        });
        const expanded = !showLabel ? true : (Boolean(searchQuery.trim()) || (expandedGroups[group.groupKey] ?? activeGroup));
        const GroupIcon = group.items[0]?.icon;
        const groupColor = MANAGER_NAV_GROUP_COLORS[group.groupKey] ?? DEFAULT_MANAGER_NAV_COLOR;

        if (!group.collapsible) {
          const item = group.items[0];
          if (!item) return null;
          const active = pathname === (group.domainHref ?? item.href)
            || (group.domainHref ? pathname.startsWith(`${group.domainHref}/`) : (item.href !== '/' && pathname.startsWith(`${item.href}/`)))
            || pathname === item.href
            || (item.href !== '/' && pathname.startsWith(`${item.href}/`));
          const Icon = item.icon;
          const itemColor = MANAGER_NAV_ITEM_COLORS[item.labelKey] ?? groupColor;

          return (
            <div
              key={group.groupKey}
              className={groupIndex > 0 ? (showLabel ? 'border-t border-border pt-2.5' : 'border-t border-border pt-2') : ''}
            >
              <Link
                data-testid={`manager_navigation-sidebar-link-${item.labelKey.toLowerCase()}`}
                href={item.href}
                scroll={false}
                title={item.translatedLabel}
                aria-label={item.translatedLabel}
                aria-current={active ? 'page' : undefined}
                onClick={onNavigate}
                className={`group flex min-h-11 items-center rounded-xl text-[13px] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors ${
                  showLabel
                    ? 'w-full gap-2.5 border-s-[3px] px-2.5 py-1.5'
                    : 'mx-auto h-11 w-11 justify-center border px-0'
                } ${
                  active
                    ? `${itemColor.activeLinkClass} font-semibold`
                    : 'border-transparent text-text-secondary hover:bg-surface-hover hover:text-text-primary'
                }`}
              >
                <span
                  className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border motion-safe:transition-transform motion-safe:duration-fast group-hover:scale-105 ${
                    active ? itemColor.activeBadgeClass : itemColor.badgeClass
                  }`}
                  aria-hidden="true"
                >
                  <Icon size={15} strokeWidth={2.2} />
                </span>
                {showLabel && <span className="truncate">{item.translatedLabel}</span>}
              </Link>
            </div>
          );
        }

        return (
          <section
            key={group.groupKey}
            className={groupIndex > 0 ? (showLabel ? 'space-y-1.5 border-t border-border pt-2.5' : 'space-y-1.5 border-t border-border pt-2') : 'space-y-1.5'}
          >
            {showLabel && (
              <button
                type="button"
                aria-label={`${group.translatedGroup} navigation submenu`}
                aria-expanded={expanded}
                aria-controls={`manager-nav-group-${group.groupKey}`}
                data-testid={`manager_navigation-sidebar-group-${group.groupKey.toLowerCase()}`}
                onClick={() => onToggleGroup(group.groupKey, activeGroup)}
                className={`flex min-h-11 w-full items-center justify-between gap-2 rounded-lg px-2 py-1 text-start text-[11px] font-bold uppercase tracking-wider motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer ${activeGroup ? 'bg-surface-highlight' : 'hover:bg-surface-hover'}`}
              >
                <span className="flex min-w-0 flex-1 items-center gap-2">
                  {GroupIcon && (
                    <span
                      className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${activeGroup ? groupColor.activeBadgeClass : groupColor.badgeClass}`}
                      aria-hidden="true"
                    >
                      <GroupIcon size={12} strokeWidth={2.4} />
                    </span>
                  )}
                  <span className={`min-w-0 flex-1 truncate ${groupColor.textClass}`}>{group.translatedGroup}</span>
                </span>
                <ChevronDown aria-hidden="true" size={14} strokeWidth={2.2} className={`shrink-0 text-text-secondary motion-safe:transition-transform ${expanded ? 'rotate-180' : ''}`} />
              </button>
            )}

            <div
              id={`manager-nav-group-${group.groupKey}`}
              hidden={!expanded}
              className={
                showLabel
                  ? 'ms-1.5 space-y-1 border-s border-border ps-2'
                  : 'flex flex-col items-center space-y-1.5'
              }
            >
              {group.items.map((item) => {
                const active = pathname === item.href || (item.href !== '/' && pathname.startsWith(`${item.href}/`));
                const Icon = item.icon;
                const itemColor = MANAGER_NAV_ITEM_COLORS[item.labelKey] ?? groupColor;
                return (
                  <Link
                    key={item.href}
                    data-testid={`manager_navigation-sidebar-link-${item.labelKey.toLowerCase()}`}
                    href={item.href}
                    scroll={false}
                    title={item.translatedLabel}
                    aria-label={item.translatedLabel}
                    aria-current={active ? 'page' : undefined}
                    onClick={onNavigate}
                    className={`group flex min-h-11 items-center rounded-xl text-[13px] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors ${
                      showLabel
                        ? 'w-full gap-2.5 border-s-[3px] px-2.5 py-1.5'
                        : 'h-11 w-11 justify-center border px-0'
                    } ${
                      active
                        ? `${itemColor.activeLinkClass} font-semibold`
                        : 'border-transparent text-text-secondary hover:bg-surface-hover hover:text-text-primary'
                    }`}
                  >
                    <span
                      className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border motion-safe:transition-transform motion-safe:duration-fast group-hover:scale-105 ${
                        active ? itemColor.activeBadgeClass : itemColor.badgeClass
                      }`}
                      aria-hidden="true"
                    >
                      <Icon size={15} strokeWidth={2.2} />
                    </span>
                    {showLabel && <span className="truncate">{item.translatedLabel}</span>}
                  </Link>
                );
              })}
            </div>
          </section>
        );
      })}
    </nav>
  );
}
