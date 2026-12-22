"use client";
// RESPONSIBILITY: Renders a document.body-portaled accessible searchable combobox selector with viewport clamping and auto-flip.
// DATA FLOW: trigger click / keyboard navigation -> portaled popover menu -> onChange + focus restoration.

import { useTranslations } from 'next-intl';
import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Search, ChevronDown, Check } from 'lucide-react';
import type { AdminSearchableDropdownOption, AdminSearchableDropdownProps } from '@/app/frontend_admin/admin_hr/hr_staff_management/types/AdminHrStaffManagementSearchableDropdownTypes';

const DROPDOWN_MARGIN = 8;
const DROPDOWN_ESTIMATED_HEIGHT = 300;

interface DropdownCoords {
  top?: number;
  bottom?: number;
  left: number;
  width: number;
}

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
  const [coords, setCoords] = useState<DropdownCoords>({ left: 0, width: 220, top: 0 });
  const triggerRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<Array<HTMLDivElement | null>>([]);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const portalRef = useRef<HTMLDivElement>(null);
  const listboxId = useId();

  const selectedOption = options.find((opt) => opt.value === value);
  const accessibleName = ariaLabel?.trim() || (selectedOption ? selectedOption.label : placeholder?.trim()) || t('admin_layout.components/searchable_dropdown.text_5616c87222');
  const filteredOptions = options.filter((opt) => opt.label.toLowerCase().includes(searchTerm.trim().toLowerCase()));
  const safeActiveIndex = Math.min(activeIndex, Math.max(0, filteredOptions.length - 1));
  const isMenuOpen = isOpen && !disabled;

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom - DROPDOWN_MARGIN;
    const openUpward = spaceBelow < DROPDOWN_ESTIMATED_HEIGHT && rect.top > spaceBelow;
    const width = Math.min(Math.max(rect.width, 180), window.innerWidth - DROPDOWN_MARGIN * 2);
    const left = Math.min(Math.max(DROPDOWN_MARGIN, rect.left), window.innerWidth - width - DROPDOWN_MARGIN);
    setCoords(openUpward ? { bottom: window.innerHeight - rect.top + 4, left, width } : { top: rect.bottom + 4, left, width });
  }, []);

  useLayoutEffect(() => {
    if (!isMenuOpen) return;
    updatePosition();
  }, [isMenuOpen, updatePosition]);

  useEffect(() => {
    if (!isMenuOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (dropdownRef.current?.contains(target) || portalRef.current?.contains(target)) return;
      setIsOpen(false);
      setSearchTerm('');
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
        setSearchTerm('');
        setActiveIndex(0);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [isMenuOpen, updatePosition]);

  useEffect(() => {
    if (!isMenuOpen) return;
    optionRefs.current[safeActiveIndex]?.scrollIntoView?.({ block: 'nearest' });
  }, [safeActiveIndex, isMenuOpen, searchTerm]);

  const handleSelect = (optionValue: string | number) => {
    onChange(optionValue);
    setIsOpen(false);
    setSearchTerm('');
    setActiveIndex(0);
    requestAnimationFrame(() => triggerRef.current?.focus());
  };

  const menu = isMenuOpen && typeof document !== 'undefined'
    ? createPortal(
      <div
        ref={portalRef}
        data-admin-dropdown-portal="true"
        style={{ top: coords.top, bottom: coords.bottom, left: coords.left, width: coords.width }}
        className="fixed z-40 bg-popover border border-border rounded-lg shadow-popover overflow-hidden motion-safe:transition-opacity motion-safe:duration-base"
      >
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
              if (event.key === 'Home') { event.preventDefault(); setActiveIndex(0); }
              else if (event.key === 'End') { event.preventDefault(); setActiveIndex(Math.max(0, filteredOptions.length - 1)); }
              else if (event.key === 'ArrowDown') { event.preventDefault(); setActiveIndex(Math.min(safeActiveIndex + 1, Math.max(0, filteredOptions.length - 1))); }
              else if (event.key === 'ArrowUp') { event.preventDefault(); setActiveIndex(Math.max(0, safeActiveIndex - 1)); }
              else if (event.key === 'Enter') {
                event.preventDefault();
                const option = filteredOptions[safeActiveIndex];
                if (option) handleSelect(option.value);
              }
            }}
            className="w-full min-h-11 ps-8 pe-4 py-1.5 text-sm bg-input border border-border rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring text-text-primary placeholder:text-secondary motion-safe:transition-colors motion-safe:duration-base focus-visible:ring-offset-2 focus-visible:ring-offset-page"
            placeholder={t('admin_layout.components/searchable_dropdown.text_6d7a30a931')}
            data-testid={testId ? `${testId}-search` : undefined}
            value={searchTerm}
            onChange={(event) => { setSearchTerm(event.target.value); setActiveIndex(0); }}
            autoFocus
          />
        </div>

        <div id={listboxId} className="max-h-60 overflow-y-auto p-1 custom-scrollbar" role="listbox" aria-label={accessibleName} data-testid="admin_navigation-admin-searchable-dropdown-search-3">
          {filteredOptions.length > 0 ? (
            filteredOptions.map((option: AdminSearchableDropdownOption, index) => (
              <div
                key={option.value}
                ref={(element) => { optionRefs.current[index] = element; }}
                id={`${listboxId}-option-${index}`}
                onMouseEnter={() => setActiveIndex(index)}
                className={`focus-visible:ring-offset-2 focus-visible:ring-offset-page min-w-11 motion-safe:active:scale-95 motion-safe:transition-colors motion-safe:duration-base w-full min-h-11 flex items-center justify-between px-3 py-2 text-sm rounded-md text-start cursor-pointer hover:bg-surface-hover ${option.value === value ? 'text-text-primary font-medium' : 'text-text-primary'} ${index === safeActiveIndex ? 'bg-surface-hover' : ''}`}
                onClick={() => handleSelect(option.value)}
                tabIndex={-1}
                onMouseDown={(event) => event.preventDefault()}
                role="option"
                aria-selected={option.value === value}
                data-testid={`admin_navigation-admin-searchable-dropdown-search-4-map95-${index}-1`}
              >
                <span className="truncate">{option.label}</span>
                {option.value === value && <Check size={18} className="text-text-primary" aria-hidden="true" strokeWidth={2} />}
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
        className={`focus-visible:ring-offset-2 focus-visible:ring-offset-page min-w-11 motion-safe:active:scale-95 motion-safe:transition-colors motion-safe:duration-base w-full min-h-11 bg-input border border-border rounded-lg px-4 py-2.5 flex items-center justify-between text-start ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring`}
        onClick={() => {
          if (!disabled) {
            setIsOpen((open) => !open);
            setSearchTerm('');
            setActiveIndex(Math.max(0, options.findIndex((option) => option.value === value)));
          }
        }}
        aria-label={accessibleName}
        aria-haspopup="listbox"
        aria-expanded={isMenuOpen}
        aria-disabled={disabled}
        aria-controls={isMenuOpen ? listboxId : undefined}
        disabled={disabled}
        data-testid={testId}
      >
        <span className={`text-sm ${!selectedOption ? 'text-secondary' : 'text-text-primary'} truncate`}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown size={18} className="text-secondary" aria-hidden="true" strokeWidth={2} />
      </button>
      {menu}
    </div>
  );
};
