"use client";
// RESPONSIBILITY: Renders an accessible searchable popover selector for Admin feature filters and entity selectors.
// DATA FLOW: Next.js route/lifecycle or owning module entry → feature-local components/hooks/contracts → host integration boundary (admin_navigation/components/searchable_dropdown/AdminNavigationLayoutSearchableDropdown.tsx)

import { useTranslations } from 'next-intl';
import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import { Search, ChevronDown, Check } from 'lucide-react';
import type { AdminSearchableDropdownOption, AdminSearchableDropdownProps } from '@/app/frontend_admin/admin_finance/finance_staff_ledger_management/types/AdminFinanceStaffLedgerManagementSearchableDropdownTypes';

interface PortalPosition {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
}

const VIEWPORT_PADDING = 8;
const POPOVER_GAP = 4;
const DEFAULT_MAX_HEIGHT = 280;

/**
 * AdminNavigationLayoutSearchableDropdown renders a portaled accessible searchable combobox selector.
 * @remarks Uses document.body portal (fixed z-40) with viewport clamping, auto-flip, keyboard navigation, and focus restoration.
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
  const t = useTranslations('admin_finance_staff_ledger_management');

  const [isOpen, setIsOpen] = useState(false);
  const [prevDisabled, setPrevDisabled] = useState(disabled);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [portalPos, setPortalPos] = useState<PortalPosition | null>(null);
  if (disabled !== prevDisabled) {
    setPrevDisabled(disabled);
    if (disabled) {
      setIsOpen(false);
      setSearchTerm('');
      setActiveIndex(0);
    }
  }
  const open = isOpen && !disabled;
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const listboxId = useId();

  const selectedOption = options.find((opt) => opt.value === value);
  const accessibleName = ariaLabel?.trim() || (selectedOption ? selectedOption.label : placeholder?.trim()) || t('searchAriaLabel');
  const filteredOptions = options.filter((opt) => opt.label.toLowerCase().includes(searchTerm.toLowerCase()));
  const clampedActiveIndex = Math.min(activeIndex, Math.max(0, filteredOptions.length - 1));

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const width = Math.min(Math.max(rect.width, 200), vw - VIEWPORT_PADDING * 2);
    const left = Math.max(VIEWPORT_PADDING, Math.min(rect.left, vw - width - VIEWPORT_PADDING));
    const spaceBelow = vh - rect.bottom - POPOVER_GAP - VIEWPORT_PADDING;
    const spaceAbove = rect.top - POPOVER_GAP - VIEWPORT_PADDING;
    const placeAbove = spaceBelow < 200 && spaceAbove > spaceBelow;
    const availableHeight = Math.max(140, Math.min(DEFAULT_MAX_HEIGHT, placeAbove ? spaceAbove : spaceBelow));
    const top = placeAbove ? Math.max(VIEWPORT_PADDING, rect.top - POPOVER_GAP - availableHeight) : rect.bottom + POPOVER_GAP;
    setPortalPos({ top, left, width, maxHeight: availableHeight });
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [open, updatePosition]);

  // EFFECT: Closes the dropdown popover when clicking outside both trigger container and portaled menu.
  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (dropdownRef.current?.contains(target) || popoverRef.current?.contains(target)) return;
      setIsOpen(false);
      setSearchTerm('');
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  // EFFECT: Keeps the keyboard-highlighted option scrolled into view inside the listbox.
  useEffect(() => {
    if (!open || filteredOptions.length === 0) return;
    listRef.current?.querySelector<HTMLElement>(`[id="${listboxId}-option-${clampedActiveIndex}"]`)?.scrollIntoView?.({ block: 'nearest' });
  }, [open, clampedActiveIndex, filteredOptions.length, listboxId]);

  // EFFECT: Closes the open dropdown when pressing Escape and restores focus to the trigger.
  useEffect(() => {
    if (!open) return;
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        setIsOpen(false);
        setSearchTerm('');
        setActiveIndex(0);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [open]);

  const handleSelect = (optionValue: string | number) => {
    onChange(optionValue);
    setIsOpen(false);
    setSearchTerm('');
    setActiveIndex(0);
    triggerRef.current?.focus();
  };

  const popoverNode = open ? (
    <div
      ref={popoverRef}
      data-admin-dropdown-portal="true"
      style={portalPos ? { top: portalPos.top, left: portalPos.left, width: portalPos.width, maxHeight: portalPos.maxHeight } : undefined}
      className="fixed z-40 flex flex-col bg-popover border border-border rounded-lg shadow-popover overflow-hidden motion-safe:transition-opacity motion-safe:duration-base"
    >
      <div className="p-2 border-b border-border relative shrink-0">
        <span className="absolute inset-y-0 start-4 flex items-center pointer-events-none"><Search size={18} className="text-secondary" aria-hidden="true" strokeWidth={2} /></span>
        <label htmlFor={`${listboxId}-search`} className="sr-only">{t('searchAriaLabel')}</label>
        <input
          id={`${listboxId}-search`}
          type="text"
          role="combobox"
          aria-label={accessibleName}
          aria-autocomplete="list"
          aria-expanded="true"
          aria-controls={listboxId}
          aria-activedescendant={filteredOptions[clampedActiveIndex] ? `${listboxId}-option-${clampedActiveIndex}` : undefined}
          onKeyDown={(event: ReactKeyboardEvent<HTMLInputElement>) => {
            if (event.key === 'ArrowDown') { event.preventDefault(); setActiveIndex((index) => Math.min(index + 1, Math.max(0, filteredOptions.length - 1))); }
            else if (event.key === 'ArrowUp') { event.preventDefault(); setActiveIndex((index) => Math.max(0, index - 1)); }
            else if (event.key === 'Home') { event.preventDefault(); setActiveIndex(0); }
            else if (event.key === 'End') { event.preventDefault(); setActiveIndex(Math.max(0, filteredOptions.length - 1)); }
            else if (event.key === 'Enter') { event.preventDefault(); const option = filteredOptions[clampedActiveIndex]; if (option) handleSelect(option.value); }
          }}
          className="w-full min-h-11 ps-9 pe-4 py-1.5 text-sm bg-input border border-border rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring text-text-primary placeholder:text-secondary motion-safe:transition-all motion-safe:duration-base ease-in-out focus-visible:ring-offset-2 focus-visible:ring-offset-page"
          placeholder={t('searchPlaceholder')}
          data-testid={testId ? `${testId}-search` : undefined}
          value={searchTerm}
          onChange={(event) => { setSearchTerm(event.target.value); setActiveIndex(0); }}
          autoFocus
        />
      </div>

      <div ref={listRef} id={listboxId} className="max-h-60 overflow-y-auto p-1 custom-scrollbar" role="listbox" aria-label={accessibleName} data-testid="admin_navigation-admin-searchable-dropdown-search-3">
        {filteredOptions.length > 0 ? (
          filteredOptions.map((option: AdminSearchableDropdownOption, __testIdIndex95) => (
            <div
              key={option.value}
              id={`${listboxId}-option-${__testIdIndex95}`}
              onMouseEnter={() => setActiveIndex(__testIdIndex95)}
              className={`focus-visible:ring-offset-2 focus-visible:ring-offset-page min-w-11 motion-safe:active:scale-95 motion-safe:transition-all motion-safe:duration-base ease-in-out w-full min-h-11 flex items-center justify-between px-3 py-2 text-sm rounded-md text-left cursor-pointer hover:bg-surface-hover text-text-primary ${option.value === value ? 'font-medium' : ''} ${__testIdIndex95 === clampedActiveIndex ? 'bg-surface-hover' : ''}`}
              onClick={() => handleSelect(option.value)}
              tabIndex={-1}
              onMouseDown={(event) => event.preventDefault()}
              role="option"
              aria-selected={option.value === value}
              data-testid={`admin_navigation-admin-searchable-dropdown-search-4-map95-${__testIdIndex95}-1`}>
              <span className="truncate">{option.label}</span>
              {option.value === value && <Check size={18} className="text-text-primary shrink-0" aria-hidden="true" strokeWidth={2} />}
            </div>
          ))
        ) : (
          <div className="px-3 py-4 text-sm text-center text-secondary" role="status" data-testid="admin_navigation-admin-searchable-dropdown-search-5">
            {t('noOptionsFound')}</div>
        )}
      </div>
    </div>
  ) : null;

  return (
    <div className={`relative w-full ${className}`} ref={dropdownRef}>
      <button
        ref={triggerRef}
        type="button"
        className={`focus-visible:ring-offset-2 focus-visible:ring-offset-page min-w-11 motion-safe:active:scale-95 motion-safe:transition-all motion-safe:duration-base ease-in-out w-full min-h-11 bg-input border border-border rounded-lg px-4 py-2.5 flex items-center justify-between text-left ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring`}
        onClick={() => { if (!disabled) { setIsOpen((wasOpen) => !wasOpen); setSearchTerm(''); setActiveIndex(Math.max(0, filteredOptions.findIndex((option) => option.value === value))); } }}
        aria-label={accessibleName}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        disabled={disabled}
        data-testid={testId}>
        <span className={`text-sm ${!selectedOption ? 'text-secondary' : 'text-text-primary'} truncate`}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown size={18} className="text-secondary shrink-0" aria-hidden="true" strokeWidth={2} />
      </button>

      {popoverNode && typeof document !== 'undefined' ? createPortal(popoverNode, document.body) : null}
    </div>
  );
};
