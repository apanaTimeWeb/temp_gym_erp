"use client";
// RESPONSIBILITY: Renders an accessible searchable popover selector for Admin attendance filters.
// DATA FLOW: trigger/keyboard input → AdminAttendanceDashboardSearchableDropdown → selected value emitted cleanly.

import { Check, ChevronDown, Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type {
  AdminSearchableDropdownOption,
  AdminSearchableDropdownProps,
} from '@/app/frontend_admin/admin_attendance/attendance_dashboard/types/AdminAttendanceDashboardSearchableDropdownTypes';

interface PortalPosition {
  top: number;
  left: number;
  width: number;
  openUpward: boolean;
}

const DROPDOWN_MAX_HEIGHT_PX = 312;
const VIEWPORT_MARGIN_PX = 8;
const MENU_OFFSET_PX = 4;

/**
 * @description Accessible searchable dropdown selector using pure semantic tokens, document.body portal at z-40, viewport clamping/flip, and full keyboard nav.
 * @dependencies Consumes AdminSearchableDropdownTypes and next-intl translations.
 * @edge-case Clamps activeIndex cleanly without calling setState in effects, repositions on capture scroll/resize, and automatically closes when disabled.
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
  const [portalPosition, setPortalPosition] = useState<PortalPosition | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const portalRef = useRef<HTMLDivElement>(null);
  const listboxId = useId();

  const effectiveIsOpen = isOpen && !disabled;
  const selectedOption = options.find((opt) => opt.value === value);
  const accessibleName =
    ariaLabel?.trim() ||
    (selectedOption ? selectedOption.label : placeholder?.trim()) ||
    t('attendance.shared.dropdown.searchOptions');
  const filteredOptions = options.filter((opt) =>
    opt.label.toLowerCase().includes(searchTerm.trim().toLowerCase()),
  );
  const safeActiveIndex =
    filteredOptions.length > 0 ? Math.min(activeIndex, filteredOptions.length - 1) : 0;

  const updatePortalPosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom - VIEWPORT_MARGIN_PX;
    const spaceAbove = rect.top - VIEWPORT_MARGIN_PX;
    const openUpward = spaceBelow < DROPDOWN_MAX_HEIGHT_PX && spaceAbove > spaceBelow;
    const width = Math.min(Math.max(rect.width, 160), window.innerWidth - VIEWPORT_MARGIN_PX * 2);
    const maxLeft = Math.max(VIEWPORT_MARGIN_PX, window.innerWidth - width - VIEWPORT_MARGIN_PX);
    const left = Math.min(Math.max(rect.left, VIEWPORT_MARGIN_PX), maxLeft);
    const top = openUpward
      ? Math.max(VIEWPORT_MARGIN_PX, rect.top - MENU_OFFSET_PX)
      : Math.min(rect.bottom + MENU_OFFSET_PX, window.innerHeight - VIEWPORT_MARGIN_PX);
    setPortalPosition({ top, left, width, openUpward });
  }, []);

  // EFFECT: Keep portal popover positioned relative to trigger across scroll (capture) and resize.
  useEffect(() => {
    if (!effectiveIsOpen) return;
    updatePortalPosition();
    window.addEventListener('resize', updatePortalPosition);
    window.addEventListener('scroll', updatePortalPosition, true);
    return () => {
      window.removeEventListener('resize', updatePortalPosition);
      window.removeEventListener('scroll', updatePortalPosition, true);
    };
  }, [effectiveIsOpen, updatePortalPosition]);

  // EFFECT: Keep highlighted option scrolled into view while dropdown listbox is open.
  useEffect(() => {
    if (!effectiveIsOpen || !filteredOptions.length) return;
    document.getElementById(`${listboxId}-option-${safeActiveIndex}`)?.scrollIntoView?.({ block: 'nearest' });
  }, [safeActiveIndex, effectiveIsOpen, filteredOptions.length, listboxId]);

  // EFFECT: Dismiss dropdown on outside click (treating trigger and portal menu as inside).
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      const inTrigger = dropdownRef.current?.contains(target) ?? false;
      const inPortal = portalRef.current?.contains(target) ?? false;
      if (!inTrigger && !inPortal) {
        setIsOpen(false);
        setSearchTerm('');
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // EFFECT: Dismiss open dropdown and restore focus to trigger when Escape is pressed.
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && effectiveIsOpen) {
        setIsOpen(false);
        setSearchTerm('');
        setActiveIndex(0);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [effectiveIsOpen]);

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
        className={`focus-visible:ring-offset-2 focus-visible:ring-offset-page min-w-11 motion-safe:active:scale-95 motion-safe:transition-all motion-safe:duration-base ease-in-out w-full min-h-11 bg-input border border-border-input rounded-lg px-4 py-2.5 flex items-center justify-between text-start ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring`}
        onClick={() => {
          if (!disabled) {
            setIsOpen((open) => !open);
            setSearchTerm('');
            setActiveIndex(Math.max(0, filteredOptions.findIndex((option) => option.value === value)));
          }
        }}
        aria-label={accessibleName}
        aria-haspopup="listbox"
        aria-expanded={effectiveIsOpen}
        aria-controls={effectiveIsOpen ? listboxId : undefined}
        disabled={disabled}
        data-testid={testId}
      >
        <span className={`text-sm ${!selectedOption ? 'text-secondary' : 'text-text-primary'} truncate`}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown size={18} className="text-secondary shrink-0" aria-hidden="true" strokeWidth={2} />
      </button>

      {effectiveIsOpen && typeof document !== 'undefined'
        ? createPortal(
            <div
              ref={portalRef}
              style={
                portalPosition
                  ? {
                      position: 'fixed',
                      top: portalPosition.top,
                      left: portalPosition.left,
                      width: portalPosition.width,
                      transform: portalPosition.openUpward ? 'translateY(-100%)' : undefined,
                    }
                  : { position: 'fixed', top: 0, left: 0, visibility: 'hidden' }
              }
              className="z-40 bg-popover border border-border rounded-lg shadow-popover overflow-hidden motion-safe:transition-opacity motion-safe:duration-fast"
            >
              <div className="p-2 border-b border-border relative">
                <span className="absolute inset-y-0 start-4 flex items-center">
                  <Search size={18} className="text-secondary" aria-hidden="true" strokeWidth={2} />
                </span>
                <label htmlFor={`${listboxId}-search`} className="sr-only">
                  {t('attendance.shared.dropdown.searchOptions')}
                </label>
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
                    if (event.key === 'ArrowDown') {
                      event.preventDefault();
                      setActiveIndex((index) => Math.min(index + 1, Math.max(0, filteredOptions.length - 1)));
                    } else if (event.key === 'ArrowUp') {
                      event.preventDefault();
                      setActiveIndex((index) => Math.max(0, index - 1));
                    } else if (event.key === 'Home') {
                      event.preventDefault();
                      setActiveIndex(0);
                    } else if (event.key === 'End') {
                      event.preventDefault();
                      setActiveIndex(Math.max(0, filteredOptions.length - 1));
                    } else if (event.key === 'Enter') {
                      event.preventDefault();
                      const option = filteredOptions[safeActiveIndex];
                      if (option) handleSelect(option.value);
                    }
                  }}
                  className="w-full min-h-11 ps-8 pe-4 py-1.5 text-sm bg-input border border-border-input rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring text-text-primary placeholder:text-secondary motion-safe:transition-all motion-safe:duration-base ease-in-out focus-visible:ring-offset-2 focus-visible:ring-offset-page"
                  placeholder={t('attendance.shared.dropdown.searchPlaceholder')}
                  data-testid={testId ? `${testId}-search` : undefined}
                  value={searchTerm}
                  onChange={(event) => {
                    setSearchTerm(event.target.value);
                    setActiveIndex(0);
                  }}
                  autoFocus
                />
              </div>

              <div
                id={listboxId}
                className="max-h-60 overflow-y-auto p-1"
                role="listbox"
                aria-label={accessibleName}
                data-testid="admin_navigation-admin-searchable-dropdown-search-3"
              >
                {filteredOptions.length > 0 ? (
                  filteredOptions.map((option: AdminSearchableDropdownOption, index) => (
                    <div
                      key={option.value}
                      id={`${listboxId}-option-${index}`}
                      onMouseEnter={() => setActiveIndex(index)}
                      tabIndex={-1}
                      onMouseDown={(event) => event.preventDefault()}
                      className={`focus-visible:ring-offset-2 focus-visible:ring-offset-page min-w-11 motion-safe:active:scale-95 motion-safe:transition-all motion-safe:duration-base ease-in-out w-full min-h-11 flex items-center justify-between px-3 py-2 text-sm rounded-md text-start cursor-pointer hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-inset text-text-primary ${option.value === value ? 'font-medium' : ''} ${index === safeActiveIndex ? 'bg-surface-hover' : ''}`}
                      onClick={() => handleSelect(option.value)}
                      role="option"
                      aria-selected={option.value === value}
                      data-testid={`admin_navigation-admin-searchable-dropdown-search-4-map95-${index}-1`}
                    >
                      <span className="truncate">{option.label}</span>
                      {option.value === value ? <Check size={18} className="text-text-primary shrink-0" aria-hidden="true" strokeWidth={2} /> : null}
                    </div>
                  ))
                ) : (
                  <div className="px-3 py-4 text-sm text-center text-secondary" role="status" data-testid="admin_navigation-admin-searchable-dropdown-search-5">
                    {t('attendance.shared.dropdown.noResults')}
                  </div>
                )}
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
};
