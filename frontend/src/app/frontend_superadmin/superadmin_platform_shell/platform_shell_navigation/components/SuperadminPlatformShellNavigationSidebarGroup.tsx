// RESPONSIBILITY: Renders one collapsible Superadmin sidebar navigation domain group and its destination links without inline style overrides or raw hex colors.
'use client';

import { ChevronDown, LayoutDashboard } from 'lucide-react';
import Link from 'next/link';

import {
  DEFAULT_SUPERADMIN_NAV_COLOR,
  SUPERADMIN_NAV_GROUP_COLORS,
  SUPERADMIN_NAV_ITEM_COLORS,
} from '@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_navigation/components/SuperadminPlatformShellNavigationSidebarColors';

import type { SuperadminPlatformShellNavigationGroupConfig } from '@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_navigation/constants/superadmin_platform_shell_navigation_config.constants';

export interface SuperadminPlatformShellNavigationSidebarGroupProps {
  group: SuperadminPlatformShellNavigationGroupConfig;
  groupIndex: number;
  pathname: string;
  searchQuery: string;
  showLabel: boolean;
  isExpanded: boolean;
  onToggleGroup: (labelKey: string, nextExpanded: boolean) => void;
  onNavigateItem: () => void;
  translate: (key: string) => string;
}

/** @description Renders a domain group header and its semantic-token styled navigation links in expanded or collapsed mode. */
export default function SuperadminPlatformShellNavigationSidebarGroup({
  group,
  groupIndex,
  pathname,
  searchQuery,
  showLabel,
  isExpanded,
  onToggleGroup,
  onNavigateItem,
  translate,
}: SuperadminPlatformShellNavigationSidebarGroupProps) {
  const activeGroup = group.items.some(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`),
  );
  const searching = searchQuery.trim().length > 0;
  const showChildren = !showLabel ? true : searching || isExpanded;
  const sectionId = `superadmin-domain-${group.labelKey.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  const groupColor = SUPERADMIN_NAV_GROUP_COLORS[group.labelKey] ?? DEFAULT_SUPERADMIN_NAV_COLOR;
  const GroupIcon = group.icon ?? LayoutDashboard;

  return (
    <div
      className={
        groupIndex > 0
          ? showLabel
            ? 'pt-3 border-t border-border'
            : 'pt-2 border-t border-border'
          : ''
      }
    >
      {showLabel && (
        <button
          type="button"
          aria-expanded={showChildren}
          aria-controls={sectionId}
          onClick={() => onToggleGroup(group.labelKey, !showChildren)}
          className={`flex w-full min-h-11 items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-start text-xs font-bold uppercase tracking-wider focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors cursor-pointer ${
            activeGroup ? 'bg-surface-highlight' : 'hover:bg-surface-hover'
          }`}
        >
          <span className="flex items-center gap-2 min-w-0">
            <span
              className={`w-7 h-7 rounded-md border inline-flex items-center justify-center shrink-0 ${
                activeGroup ? groupColor.activeBadgeClasses : groupColor.badgeClasses
              }`}
              aria-hidden="true"
            >
              <GroupIcon size={18} strokeWidth={2} />
            </span>
            <span className={`text-start leading-tight ${groupColor.textClasses}`}>{translate(group.labelKey)}</span>
          </span>
          <ChevronDown
            size={18}
            strokeWidth={2}
            aria-hidden="true"
            className={`shrink-0 text-text-secondary motion-safe:transition-transform motion-safe:duration-fast ${showChildren ? 'rotate-180' : ''}`}
          />
        </button>
      )}

      <div
        id={sectionId}
        hidden={!showChildren}
        className={
          showLabel
            ? 'mt-2 space-y-1.5 ps-2 ms-1.5 border-s border-border'
            : 'space-y-1.5 flex flex-col items-center'
        }
      >
        {group.items.map((item) => {
          const active =
            pathname === item.href ||
            (item.href !== '/' && pathname.startsWith(`${item.href}/`));
          const Icon = item.icon;
          const itemColor = SUPERADMIN_NAV_ITEM_COLORS[item.labelKey] ?? groupColor;

          return (
            <Link
              key={item.href}
              href={item.href}
              title={translate(item.labelKey)}
              aria-label={!showLabel ? translate(item.labelKey) : undefined}
              aria-current={active ? 'page' : undefined}
              onClick={onNavigateItem}
              className={`group flex min-h-11 items-center rounded-xl text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all ${
                showLabel
                  ? 'w-full gap-2.5 px-2.5 py-2 border-s-2'
                  : 'w-11 h-11 justify-center px-0 border'
              } ${
                active
                  ? `${itemColor.activeLinkClasses} font-semibold shadow-card`
                  : 'border-transparent text-text-secondary hover:bg-surface-hover hover:text-text-primary'
              }`}
              data-testid={`SuperadminPlatformShellLayoutStyles-superadmin-sidebar-link-${item.href.replace(/[^a-zA-Z0-9_-]/g, '-')}`}
            >
              <span
                className={`w-7 h-7 rounded-lg border inline-flex items-center justify-center shrink-0 motion-safe:transition-all motion-safe:duration-fast motion-safe:group-hover:scale-105 ${
                  active ? itemColor.activeBadgeClasses : itemColor.badgeClasses
                }`}
                aria-hidden="true"
              >
                <Icon size={18} strokeWidth={2} />
              </span>
              {showLabel && <span className="truncate">{translate(item.labelKey)}</span>}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
