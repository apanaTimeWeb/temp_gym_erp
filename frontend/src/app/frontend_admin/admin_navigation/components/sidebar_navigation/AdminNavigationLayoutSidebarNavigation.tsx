"use client";
// RESPONSIBILITY: Renders the Admin 8-group / 12-domain sidebar hierarchy with collapsible groups, semantic icon badges, and accessible grouping.

import { useMemo, useState } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { ChevronDown } from 'lucide-react';
import { useTranslations } from 'next-intl';
import {
  ADMIN_DOMAIN_ROOT_ROUTES,
  ADMIN_NAV_GROUPS,
  isAdminReportPathname,
} from '@/app/frontend_admin/admin_navigation/constants/AdminNavigationShellNavConstants';
import {
  ADMIN_NAV_GROUP_COLORS,
  ADMIN_NAV_ITEM_COLORS,
  DEFAULT_ADMIN_NAV_COLOR,
} from '@/app/frontend_admin/admin_navigation/constants/AdminNavigationSidebarColors';
import type { AdminNavigationLayoutSidebarNavigationProps } from '@/app/frontend_admin/admin_navigation/types/AdminNavigationLayoutSidebarPropsTypes';

export default function AdminNavigationLayoutSidebarNavigation({
  isCollapsed,
  isMobileOpen,
  searchQuery,
}: AdminNavigationLayoutSidebarNavigationProps) {
  const t = useTranslations();
  const pathname = usePathname();
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});
  const filteredNavGroups = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLocaleLowerCase();
    if (!normalizedQuery) return ADMIN_NAV_GROUPS;

    return ADMIN_NAV_GROUPS
      .map((group) => ({
        ...group,
        items: group.items.filter((item) =>
          t(`admin_navigation.AdminNavigation.items.${item.labelKey}`)
            .toLocaleLowerCase()
            .includes(normalizedQuery),
        ),
      }))
      .filter((group) => group.items.length > 0);
  }, [searchQuery, t]);

  const showLabel = !isCollapsed || isMobileOpen;

  const onReportRoute = isAdminReportPathname(pathname);
  const isItemActive = (itemHref: string) => (
    onReportRoute
      ? itemHref === ADMIN_DOMAIN_ROOT_ROUTES.reports
      : pathname === itemHref || pathname.startsWith(`${itemHref}/`)
  );

  return (
    <nav
      className={`flex-1 overflow-y-auto py-3.5 ${showLabel ? 'px-2.5 space-y-3.5' : 'px-1.5 space-y-2.5'} trainer-shell-scrollbar`}
      aria-label={t('admin_navigation.AdminNavigationLayoutSidebar.text_sidebarLabel')}
    >
      {filteredNavGroups.length === 0 ? (
        <div className="text-center py-4 text-sm text-secondary">
          {t('admin_navigation.AdminNavigationLayoutSidebar.text_a68d28f1ee')}
        </div>
      ) : (
        filteredNavGroups.map((group, groupIndex) => {
          const groupLabel = t(`admin_navigation.AdminNavigation.groups.${group.groupKey}`);
          const groupLabelId = `admin-navigation-sidebar-group-label-${group.groupKey}`;
          const sectionId = `admin-domain-${group.groupKey}`;
          const groupColor = ADMIN_NAV_GROUP_COLORS[group.groupKey] ?? DEFAULT_ADMIN_NAV_COLOR;
          const activeGroup = group.items.some((item) => isItemActive(item.href));
          const searching = searchQuery.trim().length > 0;
          const showChildren = !showLabel ? true : (searching || (expandedGroups[group.groupKey] ?? true));
          const GroupIcon = group.items[0]?.icon;

          return (
            <div
              key={group.groupKey}
              role="group"
              aria-label={groupLabel}
              aria-labelledby={groupLabelId}
              data-testid={`admin_navigation-admin-sidebar-group-${group.groupKey}`}
              className={groupIndex > 0 ? 'border-t border-border pt-3' : undefined}
            >
              {showLabel ? (
                <button
                  type="button"
                  aria-expanded={showChildren}
                  aria-controls={sectionId}
                  onClick={() => {
                    setExpandedGroups((previous) => ({ ...previous, [group.groupKey]: !showChildren }));
                  }}
                  className={`flex w-full min-h-11 items-center justify-between gap-2 rounded-lg px-2 py-1 mb-1.5 text-start text-xs font-bold uppercase tracking-wider focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors cursor-pointer ${
                    activeGroup ? 'bg-surface-highlight' : 'hover:bg-surface-hover'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    {GroupIcon && (
                      <span
                        className={`w-5 h-5 rounded-md border inline-flex items-center justify-center shrink-0 ${groupColor.iconClass} ${groupColor.badgeBgClass}`}
                        aria-hidden="true"
                      >
                        <GroupIcon size={12} strokeWidth={2.4} />
                      </span>
                    )}
                    <span
                      id={groupLabelId}
                      data-testid={`admin_navigation-admin-sidebar-group-label-${group.groupKey}`}
                      className={`block truncate ${groupColor.iconClass}`}
                    >
                      {groupLabel}
                    </span>
                  </span>
                  <ChevronDown
                    size={18}
                    strokeWidth={2}
                    aria-hidden="true"
                    className={`shrink-0 text-secondary motion-safe:transition-transform ${showChildren ? 'rotate-180' : ''}`}
                  />
                </button>
              ) : (
                <p
                  id={groupLabelId}
                  data-testid={`admin_navigation-admin-sidebar-group-label-${group.groupKey}`}
                  className="sr-only"
                >
                  {groupLabel}
                </p>
              )}
              <div
                id={sectionId}
                hidden={!showChildren}
                className={showLabel ? 'mt-1 space-y-1 ps-2 ms-1.5 border-s border-border' : 'space-y-1.5 flex flex-col items-center'}
              >
                {group.items.map((item) => {
                  const active = isItemActive(item.href);
                  const Icon = item.icon;
                  const label = t(`admin_navigation.AdminNavigation.items.${item.labelKey}`);
                  const itemColor = ADMIN_NAV_ITEM_COLORS[item.labelKey] ?? groupColor;

                  return (
                    <Link
                      data-testid={`admin_navigation-admin-sidebar-navigate-${item.labelKey}`}
                      key={item.href}
                      href={item.href}
                      aria-label={label}
                      title={`${groupLabel} — ${label}`}
                      aria-current={active ? 'page' : undefined}
                      className={`group flex min-h-11 items-center rounded-xl text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all ${
                        showLabel
                          ? 'w-full gap-2.5 px-2.5 py-1.5 border-s-2'
                          : 'w-11 h-11 justify-center px-0 border'
                      } ${
                        active
                          ? `text-text-primary font-semibold shadow-card ${itemColor.activeRowClass} ${itemColor.activeBorderClass}`
                          : 'border-transparent text-secondary hover:bg-surface-hover hover:text-text-primary'
                      }`}
                    >
                      <span
                        className={`w-7 h-7 rounded-lg border inline-flex items-center justify-center shrink-0 motion-safe:transition-all motion-safe:duration-fast motion-safe:group-hover:scale-105 ${
                          active ? itemColor.activeBadgeClass : `${itemColor.badgeBgClass} ${itemColor.iconClass}`
                        }`}
                        aria-hidden="true"
                      >
                        <Icon size={18} strokeWidth={2} />
                      </span>
                      {showLabel && (
                        <span className="truncate">{label}</span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })
      )}
    </nav>
  );
}
