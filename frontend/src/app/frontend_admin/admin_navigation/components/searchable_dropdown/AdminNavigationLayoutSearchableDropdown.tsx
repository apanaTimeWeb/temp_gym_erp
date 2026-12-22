"use client";
// RESPONSIBILITY: Renders an accessible searchable popover selector for Admin feature filters and entity selectors.
// DATA FLOW: Next.js route/lifecycle or owning module entry → feature-local components/hooks/contracts → host integration boundary (admin_navigation/components/searchable_dropdown/AdminNavigationLayoutSearchableDropdown.tsx)

import { useTranslations } from 'next-intl';
import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Search, ChevronDown, Check } from 'lucide-react';
import type { AdminSearchableDropdownOption, AdminSearchableDropdownProps } from '@/app/frontend_admin/admin_navigation/types/AdminNavigationLayoutSearchableDropdownTypes';

const POPOVER_MAX_HEIGHT = 300;
const POPOVER_GAP = 4;
const VIEWPORT_PADDING = 8;

interface PopoverCoords {
  top?: number;
  bottom?: number;
  left: number;
  width: number;
}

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
  const [coords, setCoords] = useState<PopoverCoords | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const portalRef = useRef<HTMLDivElement>(null);
  const selectedOption = options.find((opt) => opt.value === value);
  const accessibleName = ariaLabel?.trim() || (selectedOption ? selectedOption.label : placeholder?.trim()) || t('admin_layout.components/searchable_dropdown.text_5616c87222');
  const listboxId = useId();
  const filteredOptions = options.filter((opt) => opt.label.toLowerCase().includes(searchTerm.toLowerCase()));
  const clampedActiveIndex = Math.max(0, Math.min(activeIndex, filteredOptions.length - 1));

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const width = Math.min(Math.max(rect.width, 180), window.innerWidth - VIEWPORT_PADDING * 2);
    const left = Math.max(VIEWPORT_PADDING, Math.min(rect.left, window.innerWidth - width - VIEWPORT_PADDING));
    const spaceBelow = window.innerHeight - rect.bottom - POPOVER_GAP - VIEWPORT_PADDING;
    const spaceAbove = rect.top - POPOVER_GAP - VIEWPORT_PADDING;
    if (spaceBelow < POPOVER_MAX_HEIGHT && spaceAbove > spaceBelow) {
      setCoords({ bottom: window.innerHeight - rect.top + POPOVER_GAP, left, width });
    } else {
      setCoords({ top: Math.max(VIEWPORT_PADDING, rect.bottom + POPOVER_GAP), left, width });
    }
  }, []);

  // EFFECT: Positions the portaled popover within viewport bounds and keeps it synced on scroll/resize.
  useEffect(() => {
    if (!isOpen || disabled) return;
    updatePosition();
    window.addEventListener('scroll', updatePosition, true);
    window.addEventListener('resize', updatePosition);
    return () => {
      window.removeEventListener('scroll', updatePosition, true);
      window.removeEventListener('resize', updatePosition);
    };
  }, [isOpen, disabled, updatePosition]);

  // EFFECT: Closes the popover when clicking outside both the trigger wrapper and the portaled menu.
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (dropdownRef.current?.contains(target) || portalRef.current?.contains(target)) return;
      setIsOpen(false);
      setSearchTerm('');
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // EFFECT: Closes the popover on Escape and restores focus to the trigger.
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isOpen) { setIsOpen(false); setSearchTerm(''); setActiveIndex(0); triggerRef.current?.focus(); }
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen]);

  const handleSelect = (optionValue: string | number) => {
    onChange(optionValue);
    setIsOpen(false);
    setSearchTerm('');
    setActiveIndex(0);
  };

  const popover = isOpen && !disabled && coords && typeof document !== 'undefined'
    ? createPortal(
      <div
        ref={portalRef}
        data-admin-dropdown-portal="true"
        style={{ top: coords.top, bottom: coords.bottom, left: coords.left, width: coords.width }}
        className="fixed z-40 bg-popover border border-border rounded-lg shadow-popover overflow-hidden motion-safe:transition-opacity motion-safe:duration-base"
      >
        <div className="p-2 border-b border-border relative">
          <span className="absolute inset-y-0 start-4 flex items-center pointer-events-none"><Search size={18} className="text-secondary" aria-hidden="true" strokeWidth={2} /></span>
          <label htmlFor={`${listboxId}-search`} className="sr-only">{t('admin_layout.components/searchable_dropdown.text_5616c87222')}</label>
          <input
            id={`${listboxId}-search`}
            type="text"
            role="combobox"
            aria-label={accessibleName}
            aria-autocomplete="list"
            aria-expanded="true"
            aria-controls={listboxId}
            aria-activedescendant={filteredOptions[clampedActiveIndex] ? `${listboxId}-option-${clampedActiveIndex}` : undefined}
            onKeyDown={(event) => {
              if (event.key === 'ArrowDown') { event.preventDefault(); setActiveIndex((index) => Math.min(index + 1, Math.max(0, filteredOptions.length - 1))); }
              else if (event.key === 'ArrowUp') { event.preventDefault(); setActiveIndex((index) => Math.max(0, index - 1)); }
              else if (event.key === 'Enter') { event.preventDefault(); const option = filteredOptions[clampedActiveIndex]; if (option) handleSelect(option.value); }
            }}
            className="w-full min-h-11 ps-8 pe-4 py-1.5 text-sm bg-input border border-border rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring text-text-primary placeholder:text-secondary motion-safe:transition-all motion-safe:duration-base ease-in-out focus-visible:ring-offset-2 focus-visible:ring-offset-page"
            placeholder={t('admin_layout.components/searchable_dropdown.text_6d7a30a931')}
            data-testid={testId ? `${testId}-search` : undefined}
            value={searchTerm}
            onChange={(event) => { setSearchTerm(event.target.value); setActiveIndex(0); }}
            autoFocus
          />
        </div>

        <div id={listboxId} className="max-h-60 overflow-y-auto p-1 custom-scrollbar" role="listbox" aria-label={accessibleName} data-testid="admin_navigation-admin-searchable-dropdown-search-3">
          {filteredOptions.length > 0 ? (
            filteredOptions.map((option: AdminSearchableDropdownOption, __testIdIndex95) => (
              <div
                key={option.value}
                id={`${listboxId}-option-${__testIdIndex95}`}
                onMouseEnter={() => setActiveIndex(__testIdIndex95)}
                onMouseDown={(event) => event.preventDefault()}
                className={`focus-visible:ring-offset-2 focus-visible:ring-offset-page min-w-11 motion-safe:active:scale-95 motion-safe:transition-all motion-safe:duration-base ease-in-out w-full min-h-11 flex items-center justify-between px-3 py-2 text-sm rounded-md text-start cursor-pointer hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-inset text-text-primary ${option.value === value ? 'font-medium' : ''} ${__testIdIndex95 === clampedActiveIndex ? 'bg-surface-hover' : ''}`}
                onClick={() => handleSelect(option.value)}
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
    )
    : null;

  return (
    <div className={`relative w-full ${className}`} ref={dropdownRef}>
      <button
        ref={triggerRef}
        type="button"
        className={`focus-visible:ring-offset-2 focus-visible:ring-offset-page min-w-11 motion-safe:active:scale-95 motion-safe:transition-all motion-safe:duration-base ease-in-out w-full min-h-11 bg-input border border-border rounded-lg px-4 py-2.5 flex items-center justify-between gap-2 text-start ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring`}
        onClick={() => { if (!disabled) { setIsOpen((open) => !open); setSearchTerm(''); setActiveIndex(Math.max(0, filteredOptions.findIndex((option) => option.value === value))); } }}
        aria-label={accessibleName}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={isOpen ? listboxId : undefined}
        disabled={disabled}
        data-testid={testId}
      >
        <span className={`text-sm ${!selectedOption ? 'text-secondary' : 'text-text-primary'} truncate`}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown size={18} className="text-secondary shrink-0" aria-hidden="true" strokeWidth={2} />
      </button>
      {popover}
    </div>
  );
};
