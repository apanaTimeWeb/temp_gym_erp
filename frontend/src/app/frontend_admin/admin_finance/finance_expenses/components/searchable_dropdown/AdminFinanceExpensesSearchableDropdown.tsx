"use client";
// RESPONSIBILITY: Renders an accessible portaled searchable popover selector for Finance Expenses filters.
// DATA FLOW: trigger button + document.body portal -> AdminFinanceExpensesSearchableDropdown -> keyboard/pointer selection routed to onChange (admin_finance/finance_expenses/components/searchable_dropdown/AdminFinanceExpensesSearchableDropdown.tsx)

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { FC, KeyboardEvent as ReactKeyboardEvent, ChangeEvent as ReactChangeEvent, MouseEvent as ReactMouseEvent } from 'react';
import { useTranslations } from 'next-intl';
import { Search, ChevronDown, Check } from 'lucide-react';
import type { AdminSearchableDropdownOption, AdminSearchableDropdownProps } from '@/app/frontend_admin/admin_finance/finance_expenses/types/AdminFinanceExpensesSearchableDropdownTypes';

const VIEWPORT_MARGIN_PX = 8;
const PANEL_GAP_PX = 4;
const ESTIMATED_PANEL_HEIGHT_PX = 310;

interface PortalPosition {
  top: number;
  left: number;
  width: number;
}

/**
 * AdminNavigationLayoutSearchableDropdown renders a portaled searchable dropdown at z-40 with viewport clamping and auto-flip.
 * @remarks Uses single-segment next-intl namespace `admin_finance_expenses` and semantic theme tokens.
 */
export const AdminNavigationLayoutSearchableDropdown: FC<AdminSearchableDropdownProps> = ({
  options,
  value,
  onChange,
  placeholder,
  ariaLabel,
  className = '',
  disabled = false,
  testId,
}) => {
  const t = useTranslations('admin_finance_expenses');
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [portalPosition, setPortalPosition] = useState<PortalPosition>({ top: 0, left: 0, width: 220 });
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const portalRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const listboxRef = useRef<HTMLDivElement>(null);
  const listboxId = useId();

  const accessibleName = ariaLabel?.trim() || placeholder?.trim() || t('searchableDropdown.selectOption');
  const selectedOption = options.find((opt) => opt.value === value);
  const filteredOptions = options.filter((opt) => opt.label.toLowerCase().includes(searchTerm.toLowerCase()));
  const safeActiveIndex = filteredOptions.length === 0 ? 0 : Math.min(activeIndex, filteredOptions.length - 1);

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const panelWidth = Math.min(Math.max(rect.width, 180), window.innerWidth - VIEWPORT_MARGIN_PX * 2);
    const spaceBelow = window.innerHeight - rect.bottom - VIEWPORT_MARGIN_PX;
    const spaceAbove = rect.top - VIEWPORT_MARGIN_PX;
    const openAbove = spaceBelow < ESTIMATED_PANEL_HEIGHT_PX && spaceAbove > spaceBelow;
    const measuredHeight = portalRef.current?.offsetHeight ?? ESTIMATED_PANEL_HEIGHT_PX;
    const rawTop = openAbove ? rect.top - measuredHeight - PANEL_GAP_PX : rect.bottom + PANEL_GAP_PX;
    const top = Math.max(VIEWPORT_MARGIN_PX, Math.min(rawTop, window.innerHeight - measuredHeight - VIEWPORT_MARGIN_PX));
    const left = Math.max(VIEWPORT_MARGIN_PX, Math.min(rect.left, window.innerWidth - panelWidth - VIEWPORT_MARGIN_PX));
    setPortalPosition({ top, left, width: panelWidth });
  }, []);

  const closeDropdown = useCallback((restoreFocus: boolean) => {
    setIsOpen(false);
    setSearchTerm('');
    setActiveIndex(0);
    if (restoreFocus) triggerRef.current?.focus();
  }, []);

  // EFFECT: Positions portal before paint and keeps it clamped on capture-phase scroll and viewport resize.
  useLayoutEffect(() => {
    if (!isOpen || disabled) return;
    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [disabled, filteredOptions.length, isOpen, updatePosition]);

  // EFFECT: Keeps the aria-activedescendant visible to keyboard-only users on long option lists.
  useEffect(() => {
    if (!isOpen || disabled || filteredOptions.length === 0) return;
    const activeOption = listboxRef.current?.querySelectorAll<HTMLElement>('[role="option"]')[safeActiveIndex];
    activeOption?.scrollIntoView?.({ block: 'nearest' });
  }, [disabled, filteredOptions.length, isOpen, safeActiveIndex]);

  // EFFECT: Focuses search input when opened and handles outside-click/Escape across trigger and portal containers.
  useEffect(() => {
    if (!isOpen || disabled) return;
    searchInputRef.current?.focus();
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!dropdownRef.current?.contains(target) && !portalRef.current?.contains(target)) {
        closeDropdown(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeDropdown(true);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [closeDropdown, disabled, isOpen]);

  const handleSelect = (optionValue: string | number) => {
    onChange(optionValue);
    closeDropdown(true);
  };

  const portalContent = isOpen && !disabled && typeof document !== 'undefined'
    ? createPortal(
      <div
        ref={portalRef}
        style={{ top: `${portalPosition.top}px`, left: `${portalPosition.left}px`, width: `${portalPosition.width}px` }}
        className="fixed z-40 bg-popover border border-border rounded-lg shadow-popover overflow-hidden motion-safe:transition-opacity motion-safe:duration-fast"
      >
        <div className="p-2 border-b border-border relative">
          <span className="pointer-events-none absolute inset-y-0 start-4 flex items-center">
            <Search size={18} className="text-secondary" aria-hidden="true" strokeWidth={2} />
          </span>
          <label htmlFor={`${listboxId}-search`} className="sr-only">{t('searchableDropdown.selectOption')}</label>
          <input
            ref={searchInputRef}
            id={`${listboxId}-search`}
            type="text"
            role="combobox"
            aria-label={accessibleName}
            aria-autocomplete="list"
            aria-expanded="true"
            aria-controls={listboxId}
            aria-activedescendant={filteredOptions[safeActiveIndex] ? `${listboxId}-option-${safeActiveIndex}` : undefined}
            onKeyDown={(event: ReactKeyboardEvent<HTMLInputElement>) => {
              if (event.key === 'ArrowDown') { event.preventDefault(); setActiveIndex(Math.min(safeActiveIndex + 1, Math.max(0, filteredOptions.length - 1))); }
              else if (event.key === 'ArrowUp') { event.preventDefault(); setActiveIndex(Math.max(0, safeActiveIndex - 1)); }
              else if (event.key === 'Home') { event.preventDefault(); setActiveIndex(0); }
              else if (event.key === 'End') { event.preventDefault(); setActiveIndex(Math.max(0, filteredOptions.length - 1)); }
              else if (event.key === 'Enter') { event.preventDefault(); const option = filteredOptions[safeActiveIndex]; if (option) handleSelect(option.value); }
            }}
            className="w-full min-h-11 ps-8 pe-4 py-1.5 text-sm bg-input border border-border-input rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring text-text-primary placeholder:text-secondary motion-safe:transition-all motion-safe:duration-base ease-in-out focus-visible:ring-offset-2 focus-visible:ring-offset-page"
            placeholder={t('searchableDropdown.searchPlaceholder')}
            data-testid={testId ? `${testId}-search` : undefined}
            value={searchTerm}
            onChange={(event: ReactChangeEvent<HTMLInputElement>) => { setSearchTerm(event.target.value); setActiveIndex(0); }}
          />
        </div>

        <div id={listboxId} ref={listboxRef} className="max-h-60 overflow-y-auto p-1 custom-scrollbar" role="listbox" aria-label={accessibleName} data-testid="admin_navigation-admin-searchable-dropdown-search-3">
          {filteredOptions.length > 0 ? (
            filteredOptions.map((option: AdminSearchableDropdownOption, index) => (
              <div
                key={option.value}
                id={`${listboxId}-option-${index}`}
                onMouseEnter={() => setActiveIndex(index)}
                className={`focus-visible:ring-offset-2 focus-visible:ring-offset-page min-w-11 motion-safe:active:scale-95 motion-safe:transition-all motion-safe:duration-base ease-in-out w-full min-h-11 flex items-center justify-between px-3 py-2 text-sm rounded-md text-start cursor-pointer hover:bg-surface-hover text-text-primary ${option.value === value ? 'font-medium' : ''} ${index === safeActiveIndex ? 'bg-surface-hover' : ''}`}
                onClick={() => handleSelect(option.value)}
                tabIndex={-1}
                onMouseDown={(event: ReactMouseEvent<HTMLDivElement>) => event.preventDefault()}
                role="option"
                aria-selected={option.value === value}
                data-testid={`admin_navigation-admin-searchable-dropdown-search-4-map95-${index}-1`}
              >
                <span className="truncate">{option.label}</span>
                {option.value === value && <Check size={18} className="text-text-primary shrink-0" aria-hidden="true" strokeWidth={2} />}
              </div>
            ))
          ) : (
            <div className="px-3 py-4 text-sm text-center text-secondary" role="status" data-testid="admin_navigation-admin-searchable-dropdown-search-5">
              {t('searchableDropdown.noResults')}
            </div>
          )}
        </div>
      </div>,
      document.body,
    )
    : null;

  return (
    <div className={`relative w-full ${className}`} ref={dropdownRef}>
      <button
        ref={triggerRef}
        type="button"
        className={`focus-visible:ring-offset-2 focus-visible:ring-offset-page min-w-11 motion-safe:active:scale-95 motion-safe:transition-all motion-safe:duration-base ease-in-out w-full min-h-11 bg-input border border-border-input rounded-lg px-4 py-2.5 flex items-center justify-between text-start ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:bg-surface-hover'} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring`}
        onClick={() => {
          if (!disabled) {
            if (isOpen) closeDropdown(false);
            else {
              setIsOpen(true);
              setSearchTerm('');
              setActiveIndex(Math.max(0, options.findIndex((option) => option.value === value)));
            }
          }
        }}
        aria-label={selectedOption ? `${accessibleName}: ${selectedOption.label}` : accessibleName}
        aria-haspopup="listbox"
        aria-expanded={isOpen && !disabled}
        aria-controls={isOpen && !disabled ? listboxId : undefined}
        disabled={disabled}
        data-testid={testId}
      >
        <span className={`text-sm ${!selectedOption ? 'text-secondary' : 'text-text-primary'} truncate`}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown size={18} className="text-secondary shrink-0" aria-hidden="true" strokeWidth={2} />
      </button>
      {portalContent}
    </div>
  );
};
