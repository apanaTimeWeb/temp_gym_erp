// RESPONSIBILITY: Renders accessible keyboard-navigable tab selector for pt_assignments without owning tab state.
'use client';

import { useRef, type KeyboardEvent } from 'react';
import { useTranslations } from 'next-intl';

import { MANAGER_PT_ASSIGNMENTS_TAB_LABEL_KEYS } from '@/app/frontend_manager/manager_schedule_personal_training/pt_assignments/constants/manager_pt_assignments_tab.constants';
import type { ManagerPtAssignmentsTabBarProps } from '@/app/frontend_manager/manager_schedule_personal_training/pt_assignments/types/manager_pt_assignments_tab_bar.types';

/**
 * @description Renders the PT feature tab selector with roving tabIndex, aria-controls, and Arrow/Home/End keyboard navigation.
 * @dependencies Receives tab options and active-tab callback from ManagerPtAssignmentsMain.
 * @edge-case Preserves accessible selected-state semantics and unique data-testid selectors for each tab.
 */
export default function ManagerPtAssignmentsTabBar({ tabs, activeTab, onChange }: ManagerPtAssignmentsTabBarProps) {
  const t = useTranslations('MANAGER_PT_ASSIGNMENTS');
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const count = tabs.length;
    if (count === 0) return;
    let nextIndex = -1;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % count;
    else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + count) % count;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = count - 1;
    if (nextIndex === -1) return;
    const nextTab = tabs[nextIndex];
    if (!nextTab) return;
    event.preventDefault();
    onChange(nextTab);
    tabRefs.current[nextIndex]?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label={t('TEXT_ARIA_SECTIONS')}
      className="flex w-full sm:w-fit overflow-x-auto scrollbar-none gap-1 rounded-2xl border border-border bg-input p-1.5"
      data-testid="manager_pt-managerpttabbar-interactive"
    >
      {tabs.map((id, index) => {
        const isActive = activeTab === id;
        return (
          <button
            key={id}
            ref={(el) => { tabRefs.current[index] = el; }}
            id={`manager-pt-tab-${id}`}
            data-testid={`manager_pt-manager-pt-tab-${id}`}
            type="button"
            role="tab"
            tabIndex={isActive ? 0 : -1}
            aria-selected={isActive}
            aria-controls={`manager-pt-panel-${id}`}
            onClick={() => onChange(id)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className={`shrink-0 whitespace-nowrap min-h-11 rounded-xl px-4 py-2 text-sm font-semibold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors ${isActive ? 'bg-card text-primary-text shadow-card border border-primary' : 'text-text-secondary hover:bg-card hover:text-primary-text'}`}
          >
            {t(MANAGER_PT_ASSIGNMENTS_TAB_LABEL_KEYS[id])}
          </button>
        );
      })}
    </div>
  );
}
