"use client";
// RESPONSIBILITY: Renders an accessible searchable popover selector for Admin attendance filters.
// DATA FLOW: trigger/keyboard input → AdminAttendanceDashboardSearchableDropdown → selected value emitted cleanly.

import { Check, ChevronDown, Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useEffect, useId, useRef, useState } from 'react';
import type {
  AdminSearchableDropdownOption,
  AdminSearchableDropdownProps,
} from '@/app/frontend_admin/admin_attendance/attendance_dashboard/types/AdminAttendanceDashboardSearchableDropdownTypes';

/**
 * @description Accessible searchable dropdown selector using pure semantic tokens, z-40 popover elevation, and full keyboard nav.
 * @dependencies Consumes AdminSearchableDropdownTypes and next-intl translations.
 * @edge-case Clamps activeIndex cleanly without calling setState in effects and automatically closes when disabled.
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
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const listboxId = useId();

  const effectiveIsOpen = isOpen && !disabled;
  const selectedOption = options.find((opt) => opt.value === value);
  const accessibleName =
    ariaLabel?.trim() ||
    (selectedOption ? selectedOption.label : placeholder?.trim()) ||
    t('admin_layout.components/searchable_dropdown.text_5616c87222');
  const filteredOptions = options.filter((opt) =>
    opt.label.toLowerCase().includes(searchTerm.trim().toLowerCase()),
  );
  const safeActiveIndex =
    filteredOptions.length > 0 ? Math.min(activeIndex, filteredOptions.length - 1) : 0;

  // EFFECT: Keep highlighted option scrolled into view while dropdown listbox is open.
  useEffect(() => {
    if (!effectiveIsOpen || !filteredOptions.length) return;
    document.getElementById(`${listboxId}-option-${safeActiveIndex}`)?.scrollIntoView?.({ block: 'nearest' });
  }, [safeActiveIndex, effectiveIsOpen, filteredOptions.length, listboxId]);

  // EFFECT: Dismiss dropdown on outside click.
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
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

      {effectiveIsOpen ? (
        <div className="absolute z-40 w-full mt-1 bg-popover border border-border rounded-lg shadow-popover overflow-hidden motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-95 motion-safe:duration-base">
          <div className="p-2 border-b border-border relative">
            <span className="absolute inset-y-0 start-4 flex items-center">
              <Search size={18} className="text-secondary" aria-hidden="true" strokeWidth={2} />
            </span>
            <label htmlFor={`${listboxId}-search`} className="sr-only">
              {t('admin_layout.components/searchable_dropdown.text_5616c87222')}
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
              placeholder={t('admin_layout.components/searchable_dropdown.text_6d7a30a931')}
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
                  className={`focus-visible:ring-offset-2 focus-visible:ring-offset-page min-w-11 motion-safe:active:scale-95 motion-safe:transition-all motion-safe:duration-base ease-in-out w-full min-h-11 flex items-center justify-between px-3 py-2 text-sm rounded-md text-start cursor-pointer hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-inset ${option.value === value ? 'text-text-primary font-medium' : 'text-text-primary'} ${index === safeActiveIndex ? 'bg-surface-hover' : ''}`}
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
                {t('admin_layout.components/searchable_dropdown.text_658e79f9dc')}
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
};
