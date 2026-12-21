"use client";
// RESPONSIBILITY: Renders an accessible portaled searchable popover selector for Admin feature filters and entity selectors.
// DATA FLOW: Trigger button → document.body portal popover (z-40) → keyboard/mouse selection callback.

import { useTranslations } from 'next-intl';
import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Search, ChevronDown, Check } from 'lucide-react';
import type { AdminSearchableDropdownOption, AdminSearchableDropdownProps } from '@/app/frontend_admin/admin_security/security_audit_logs_explorer/types/AdminSecurityAuditLogsExplorerSearchableDropdownTypes';

const POPOVER_GAP = 4;
const VIEWPORT_MARGIN = 8;
const MAX_POPOVER_HEIGHT = 312;

/**
 * AdminNavigationLayoutSearchableDropdown renders the admin searchable dropdown UI surface and coordinates only the state or handlers required by its owning module.
 * @remarks Business behavior remains inside the feature module and semantic theme tokens are consumed at the JSX boundary.
 */
export const AdminNavigationLayoutSearchableDropdown: React.FC<AdminSearchableDropdownProps> = ({
  options,
  value,
  onChange,
  placeholder,
  ariaLabel,
  className = '',
  disabled = false,
  testId,
}) => {
  const t = useTranslations();

  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [popoverCoords, setPopoverCoords] = useState<{ top: number; left: number; width: number }>({
    top: 0,
    left: 0,
    width: 0,
  });
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listboxRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const listboxId = useId();

  const selectedOption = options.find((opt) => opt.value === value);
  const accessibleName = ariaLabel?.trim() || (selectedOption ? selectedOption.label : placeholder?.trim()) || t('admin_layout.components/searchable_dropdown.text_5616c87222');
  const filteredOptions = options.filter((opt) => opt.label.toLowerCase().includes(searchTerm.trim().toLowerCase()));
  const effectiveOpen = isOpen && !disabled;
  const safeActiveIndex = filteredOptions.length > 0 ? Math.min(activeIndex, filteredOptions.length - 1) : 0;

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const popoverHeight = popoverRef.current?.offsetHeight || MAX_POPOVER_HEIGHT;
    const spaceBelow = window.innerHeight - rect.bottom - POPOVER_GAP - VIEWPORT_MARGIN;
    const shouldFlip = spaceBelow < Math.min(popoverHeight, 220) && rect.top - POPOVER_GAP - VIEWPORT_MARGIN > spaceBelow;
    const rawTop = shouldFlip ? rect.top - popoverHeight - POPOVER_GAP : rect.bottom + POPOVER_GAP;
    const top = Math.max(VIEWPORT_MARGIN, Math.min(rawTop, Math.max(VIEWPORT_MARGIN, window.innerHeight - popoverHeight - VIEWPORT_MARGIN)));
    const width = Math.max(rect.width, 160);
    const left = Math.max(VIEWPORT_MARGIN, Math.min(rect.left, Math.max(VIEWPORT_MARGIN, window.innerWidth - width - VIEWPORT_MARGIN)));
    setPopoverCoords({ top, left, width });
  }, []);

  useLayoutEffect(() => {
    if (!effectiveOpen) return;
    updatePosition();
  }, [effectiveOpen, filteredOptions.length, updatePosition]);

  useEffect(() => {
    if (!effectiveOpen) return;
    const handleReposition = () => updatePosition();
    window.addEventListener('scroll', handleReposition, true);
    window.addEventListener('resize', handleReposition);
    return () => {
      window.removeEventListener('scroll', handleReposition, true);
      window.removeEventListener('resize', handleReposition);
    };
  }, [effectiveOpen, updatePosition]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        dropdownRef.current && !dropdownRef.current.contains(target) &&
        (!popoverRef.current || !popoverRef.current.contains(target))
      ) {
        setIsOpen(false);
        setSearchTerm('');
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!effectiveOpen) return;
    listboxRef.current?.querySelector<HTMLElement>(`[id="${listboxId}-option-${safeActiveIndex}"]`)?.scrollIntoView?.({ block: 'nearest' });
  }, [safeActiveIndex, effectiveOpen, listboxId]);

  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && effectiveOpen) {
        setIsOpen(false);
        setSearchTerm('');
        setActiveIndex(0);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [effectiveOpen]);

  const handleSelect = (optionValue: string | number) => {
    onChange(optionValue);
    setIsOpen(false);
    setSearchTerm('');
    setActiveIndex(0);
    triggerRef.current?.focus();
  };

  return (
    <div className={`relative w-full ${className}`} ref={dropdownRef}>
      <button
        ref={triggerRef}
        type="button"
        className={`focus-visible:ring-offset-2 focus-visible:ring-offset-page min-w-11 motion-safe:active:scale-95 motion-safe:transition-all motion-safe:duration-base ease-in-out w-full min-h-11 bg-input border border-border rounded-lg px-4 py-2.5 flex items-center justify-between text-start ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring`}
        onClick={() => {
          if (!disabled) {
            setIsOpen((open) => !open);
            setSearchTerm('');
            setActiveIndex(Math.max(0, options.findIndex((option) => option.value === value)));
          }
        }}
        aria-label={accessibleName}
        aria-haspopup="listbox"
        aria-expanded={effectiveOpen}
        aria-controls={effectiveOpen ? listboxId : undefined}
        disabled={disabled}
        data-testid={testId}
      >
        <span className={`text-sm ${!selectedOption ? 'text-secondary' : 'text-text-primary'} truncate`}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown size={18} className="text-secondary shrink-0" aria-hidden="true" strokeWidth={2} />
      </button>

      {effectiveOpen && typeof document !== 'undefined' && createPortal(
        <div
          ref={popoverRef}
          style={{ top: popoverCoords.top, left: popoverCoords.left, width: popoverCoords.width }}
          className="fixed z-40 bg-popover border border-border rounded-lg shadow-popover overflow-hidden"
        >
          <div className="p-2 border-b border-border relative">
            <span className="pointer-events-none absolute inset-y-0 start-4 flex items-center">
              <Search size={18} className="text-secondary" aria-hidden="true" strokeWidth={2} />
            </span>
            <label htmlFor={`${listboxId}-search`} className="sr-only">{t('admin_layout.components/searchable_dropdown.text_5616c87222')}</label>
            <input
              id={`${listboxId}-search`}
              type="text"
              role="combobox"
              aria-label={accessibleName}
              aria-autocomplete="list"
              aria-expanded="true"
              aria-controls={listboxId}
              aria-activedescendant={filteredOptions[safeActiveIndex] ? `${listboxId}-option-${safeActiveIndex}` : undefined}
              onKeyDown={(event) => {
                if (event.key === 'ArrowDown') { event.preventDefault(); setActiveIndex((index) => Math.min(index + 1, Math.max(0, filteredOptions.length - 1))); }
                else if (event.key === 'ArrowUp') { event.preventDefault(); setActiveIndex((index) => Math.max(0, index - 1)); }
                else if (event.key === 'Home') { event.preventDefault(); setActiveIndex(0); }
                else if (event.key === 'End') { event.preventDefault(); setActiveIndex(Math.max(0, filteredOptions.length - 1)); }
                else if (event.key === 'Enter') { event.preventDefault(); const option = filteredOptions[safeActiveIndex]; if (option) handleSelect(option.value); }
              }}
              className="w-full min-h-11 ps-9 pe-4 py-1.5 text-sm bg-input border border-border rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring text-text-primary placeholder:text-secondary motion-safe:transition-all motion-safe:duration-base ease-in-out focus-visible:ring-offset-2 focus-visible:ring-offset-page"
              placeholder={t('admin_layout.components/searchable_dropdown.text_6d7a30a931')}
              data-testid={testId ? `${testId}-search` : undefined}
              value={searchTerm}
              onChange={(event) => { setSearchTerm(event.target.value); setActiveIndex(0); }}
              autoFocus
            />
          </div>

          <div ref={listboxRef} id={listboxId} className="max-h-60 overflow-y-auto p-1 custom-scrollbar" role="listbox" aria-label={accessibleName} data-testid="admin_navigation-admin-searchable-dropdown-search-3">
            {filteredOptions.length > 0 ? (
              filteredOptions.map((option: AdminSearchableDropdownOption, __testIdIndex95) => (
                <div
                  key={option.value}
                  id={`${listboxId}-option-${__testIdIndex95}`}
                  onMouseEnter={() => setActiveIndex(__testIdIndex95)}
                  className={`focus-visible:ring-offset-2 focus-visible:ring-offset-page min-w-11 motion-safe:active:scale-95 motion-safe:transition-all motion-safe:duration-base ease-in-out w-full min-h-11 flex items-center justify-between px-3 py-2 text-sm rounded-md text-start cursor-pointer hover:bg-surface-hover text-text-primary ${option.value === value ? 'font-medium' : ''} ${__testIdIndex95 === safeActiveIndex ? 'bg-surface-hover' : ''}`}
                  onClick={() => handleSelect(option.value)}
                  tabIndex={-1}
                  onMouseDown={(event) => event.preventDefault()}
                  role="option"
                  aria-selected={option.value === value}
                  data-testid={`admin_navigation-admin-searchable-dropdown-search-4-map95-${__testIdIndex95}-1`}
                >
                  <span className="truncate">{option.label}</span>
                  {option.value === value && <Check size={18} className="text-text-primary shrink-0" aria-hidden="true" strokeWidth={2} />}
                </div>
              ))
            ) : (
              <div className="px-3 py-4 text-sm text-center text-secondary" role="status" data-testid="admin_navigation-admin-searchable-dropdown-search-5">
                {t('admin_layout.components/searchable_dropdown.text_658e79f9dc')}
              </div>
            )}
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
};
