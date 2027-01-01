"use client";
// RESPONSIBILITY: Renders an accessible, document.body-portaled searchable popover selector with viewport clamping, auto-flip, and full keyboard navigation.
// DATA FLOW: Feature filter props -> AdminNavigationLayoutSearchableDropdown -> clamped z-40 portal listbox -> onChange callback.

import { useTranslations } from 'next-intl';
import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Search, ChevronDown, Check } from 'lucide-react';
import type { AdminSearchableDropdownOption, AdminSearchableDropdownProps } from '@/app/frontend_admin/admin_billing/billing_plans_catalog/types/AdminBillingPlansCatalogSearchableDropdownTypes';

const POPOVER_MARGIN_PX = 8;
const POPOVER_OFFSET_PX = 4;
const POPOVER_ESTIMATED_HEIGHT_PX = 280;

interface PopoverStyle {
  top: number;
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
  const t = useTranslations('plans.shared.searchableDropdown');
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [popoverStyle, setPopoverStyle] = useState<PopoverStyle | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<Array<HTMLDivElement | null>>([]);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const listboxId = useId();

  const effectiveIsOpen = isOpen && !disabled;
  const selectedOption = options.find((opt) => opt.value === value);
  const accessibleName = ariaLabel?.trim() || (selectedOption ? selectedOption.label : placeholder?.trim()) || t('searchOptions');
  const filteredOptions = options.filter((opt) => opt.label.toLowerCase().includes(searchTerm.toLowerCase()));
  const clampedActiveIndex = Math.min(activeIndex, Math.max(0, filteredOptions.length - 1));

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger || typeof window === 'undefined') return;
    const rect = trigger.getBoundingClientRect();
    const maxWidth = Math.max(160, window.innerWidth - POPOVER_MARGIN_PX * 2);
    const width = Math.min(Math.max(rect.width, 180), maxWidth);
    const left = Math.min(Math.max(POPOVER_MARGIN_PX, rect.left), window.innerWidth - width - POPOVER_MARGIN_PX);
    const popoverHeight = popoverRef.current?.offsetHeight || POPOVER_ESTIMATED_HEIGHT_PX;
    const spaceBelow = window.innerHeight - rect.bottom - POPOVER_MARGIN_PX;
    const shouldFlip = spaceBelow < popoverHeight && rect.top > spaceBelow;
    const rawTop = shouldFlip ? rect.top - popoverHeight - POPOVER_OFFSET_PX : rect.bottom + POPOVER_OFFSET_PX;
    const top = Math.max(POPOVER_MARGIN_PX, Math.min(rawTop, window.innerHeight - Math.min(popoverHeight, window.innerHeight - POPOVER_MARGIN_PX * 2) - POPOVER_MARGIN_PX));
    setPopoverStyle({ top, left, width });
  }, []);

  useLayoutEffect(() => {
    if (!effectiveIsOpen) return;
    updatePosition();
  }, [effectiveIsOpen, filteredOptions.length, updatePosition]);

  useEffect(() => {
    if (!effectiveIsOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (dropdownRef.current?.contains(target) || popoverRef.current?.contains(target)) return;
      setIsOpen(false);
      setSearchTerm('');
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setIsOpen(false);
      setSearchTerm('');
      setActiveIndex(0);
      triggerRef.current?.focus();
    };
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [effectiveIsOpen, updatePosition]);

  const handleSelect = (optionValue: string | number) => {
    if (disabled) return;
    onChange(optionValue);
    setIsOpen(false);
    setSearchTerm('');
    setActiveIndex(0);
    triggerRef.current?.focus();
  };

  useEffect(() => {
    if (effectiveIsOpen) optionRefs.current[clampedActiveIndex]?.scrollIntoView?.({ block: 'nearest' });
  }, [clampedActiveIndex, effectiveIsOpen, filteredOptions.length]);

  const popover = effectiveIsOpen && typeof document !== 'undefined'
    ? createPortal(
      <div
        ref={popoverRef}
        style={{ top: `${popoverStyle?.top ?? 0}px`, left: `${popoverStyle?.left ?? 0}px`, width: popoverStyle ? `${popoverStyle.width}px` : undefined }}
        className="fixed z-40 bg-popover border border-border rounded-lg shadow-popover overflow-hidden motion-safe:transition-opacity motion-safe:duration-base"
      >
        <div className="p-2 border-b border-border relative">
          <span className="pointer-events-none absolute inset-y-0 start-4 flex items-center">
            <Search size={18} className="text-secondary" aria-hidden="true" strokeWidth={2} />
          </span>
          <label htmlFor={`${listboxId}-search`} className="sr-only">{t('searchOptions')}</label>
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
              else if (event.key === 'Home') { event.preventDefault(); setActiveIndex(0); }
              else if (event.key === 'End') { event.preventDefault(); setActiveIndex(Math.max(0, filteredOptions.length - 1)); }
              else if (event.key === 'Enter') { event.preventDefault(); const option = filteredOptions[clampedActiveIndex]; if (option) handleSelect(option.value); }
            }}
            className="w-full min-h-11 ps-8 pe-4 py-1.5 text-sm bg-input border border-border-input rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring text-text-primary placeholder:text-secondary motion-safe:transition-all motion-safe:duration-base ease-in-out focus-visible:ring-offset-2 focus-visible:ring-offset-page"
            placeholder={t('searchPlaceholder')}
            data-testid={testId ? `${testId}-search` : undefined}
            value={searchTerm}
            onChange={(event) => { setSearchTerm(event.target.value); setActiveIndex(0); }}
            autoFocus
          />
        </div>

        <div id={listboxId} className="max-h-60 overflow-y-auto p-1 custom-scrollbar" role="listbox" aria-label={accessibleName} data-testid="admin_navigation-admin-searchable-dropdown-search-3">
          {filteredOptions.length > 0 ? (
            filteredOptions.map((option: AdminSearchableDropdownOption, optionIndex) => (
              <div
                ref={(node) => { optionRefs.current[optionIndex] = node; }}
                key={option.value}
                id={`${listboxId}-option-${optionIndex}`}
                onMouseEnter={() => setActiveIndex(optionIndex)}
                onMouseDown={(event) => event.preventDefault()}
                className={`focus-visible:ring-offset-2 focus-visible:ring-offset-page min-w-11 motion-safe:active:scale-95 motion-safe:transition-all motion-safe:duration-base ease-in-out w-full min-h-11 flex items-center justify-between px-3 py-2 text-sm rounded-md text-start cursor-pointer hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-inset text-text-primary ${option.value === value ? 'font-medium' : ''} ${optionIndex === clampedActiveIndex ? 'bg-surface-hover' : ''}`}
                onClick={() => handleSelect(option.value)}
                role="option"
                aria-selected={option.value === value}
                data-testid={`admin_navigation-admin-searchable-dropdown-search-4-map95-${optionIndex}-1`}
              >
                <span className="truncate">{option.label}</span>
                {option.value === value && <Check size={18} className="text-text-primary shrink-0" aria-hidden="true" strokeWidth={2} />}
              </div>
            ))
          ) : (
            <div className="px-3 py-4 text-sm text-center text-secondary" role="status" data-testid="admin_navigation-admin-searchable-dropdown-search-5">
              {t('noResults')}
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
        className={`focus-visible:ring-offset-2 focus-visible:ring-offset-page min-w-11 motion-safe:active:scale-95 motion-safe:transition-all motion-safe:duration-base ease-in-out w-full min-h-11 bg-input border border-border-input rounded-lg px-4 py-2.5 flex items-center justify-between text-start ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring`}
        onClick={() => {
          if (!disabled) {
            setIsOpen((open) => !open);
            setSearchTerm('');
            setActiveIndex(Math.max(0, options.findIndex((option) => option.value === value)));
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
      {popover}
    </div>
  );
};
