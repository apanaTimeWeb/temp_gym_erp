"use client";
// RESPONSIBILITY: Renders one domain accordion section and its route links in the Trainer navigation sidebar.
import type { ComponentType } from 'react';

import { ChevronDown } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';

interface SidebarNavItem {
  readonly href: string;
  readonly labelKey: string;
  readonly icon: ComponentType<{ size?: number; strokeWidth?: number }>;
}

interface SidebarNavGroup {
  readonly groupKey: string;
  readonly icon: ComponentType<{ size?: number; strokeWidth?: number }>;
  readonly items: readonly SidebarNavItem[];
}

interface TrainerNavigationSidebarGroupProps {
  group: SidebarNavGroup;
  groupIndex: number;
  pathname: string;
  showLabel: boolean;
  isExpanded: boolean;
  searching: boolean;
  onToggleGroup: (groupKey: string, currentlyVisible: boolean) => void;
  onNavigateItem: () => void;
}

/**
 * Renders a collapsible navigation domain and its route items inside the Trainer sidebar.
 */
export default function TrainerNavigationSidebarGroup({
  group,
  groupIndex,
  pathname,
  showLabel,
  isExpanded,
  searching,
  onToggleGroup,
  onNavigateItem,
}: TrainerNavigationSidebarGroupProps) {
  const t = useTranslations('TRAINER_SHELL');
  const activeGroup = group.items.some(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`),
  );
  const showChildren = !showLabel ? true : searching || isExpanded;
  const sectionId = `trainer-domain-${group.groupKey.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  const GroupIcon = group.icon;

  return (
    <div className={groupIndex > 0 ? 'pt-2.5 border-t border-border' : ''}>
      {showLabel && (
        <button
          type="button"
          aria-expanded={showChildren}
          aria-controls={sectionId}
          onClick={() => onToggleGroup(group.groupKey, showChildren)}
          className={`flex w-full min-h-11 items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-start text-xs font-bold uppercase tracking-wider focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors cursor-pointer ${
            activeGroup
              ? 'text-text-primary bg-surface-highlight'
              : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
          }`}
        >
          <span className="flex items-center gap-2 min-w-0">
            <span
              data-nav-tone={group.groupKey}
              data-active={activeGroup || undefined}
              className="trainer-nav-group-badge w-5 h-5 rounded flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              <GroupIcon size={12} strokeWidth={2.4} />
            </span>
            <span className="truncate">{t(group.groupKey)}</span>
          </span>
          <ChevronDown
            size={14}
            strokeWidth={2.2}
            aria-hidden="true"
            className={`shrink-0 text-text-secondary motion-safe:transition-transform ${showChildren ? 'rotate-180' : ''}`}
          />
        </button>
      )}
      <div
        id={sectionId}
        hidden={!showChildren}
        className={
          showLabel
            ? 'mt-1.5 space-y-1 ps-2 ms-2 border-s border-border'
            : 'space-y-1.5 flex flex-col items-center'
        }
      >
        {group.items.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          const testIdSuffix = item.href.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '');

          return (
            <Link
              key={item.href}
              href={item.href}
              title={t(item.labelKey)}
              aria-label={!showLabel ? t(item.labelKey) : undefined}
              aria-current={active ? 'page' : undefined}
              onClick={onNavigateItem}
              data-nav-tone={item.labelKey}
              data-active={active || undefined}
              className={`trainer-nav-item-link group relative flex items-center rounded-xl text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors border ${
                showLabel ? 'w-full min-h-11 gap-2.5 px-2.5 py-1.5' : 'w-11 min-h-11 justify-center px-0'
              } ${
                active
                  ? 'text-text-primary font-semibold'
                  : 'border-transparent text-text-secondary font-medium hover:bg-surface-hover hover:text-text-primary'
              }`}
              data-testid={`trainer_navigation-sidebar-nav${testIdSuffix}`}
            >
              {active && showLabel && (
                <span
                  aria-hidden="true"
                  className="trainer-nav-item-indicator w-1 h-4 rounded-full shrink-0"
                />
              )}
              <span
                data-nav-tone={item.labelKey}
                data-active={active || undefined}
                className="trainer-nav-item-badge w-7 h-7 rounded-lg inline-flex items-center justify-center shrink-0 motion-safe:transition-colors"
                aria-hidden="true"
              >
                <Icon size={15} strokeWidth={active ? 2.4 : 2} />
              </span>
              {showLabel && <span className="truncate flex-1">{t(item.labelKey)}</span>}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
