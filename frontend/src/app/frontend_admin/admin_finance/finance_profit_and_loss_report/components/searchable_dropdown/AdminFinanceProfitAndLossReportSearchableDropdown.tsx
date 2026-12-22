"use client";
// RESPONSIBILITY: Renders an accessible, document.body-portaled searchable popover selector for P&L Report filters.
// DATA FLOW: Trigger bounding rect + option list -> clamped/auto-flipped fixed z-40 portal -> selected value callback.

import { useTranslations } from 'next-intl';
import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { Search, ChevronDown, Check } from 'lucide-react';
import type { AdminSearchableDropdownOption, AdminSearchableDropdownProps } from '@/app/frontend_admin/admin_finance/finance_profit_and_loss_report/types/AdminFinanceProfitAndLossReportSearchableDropdownTypes';

const ESTIMATED_POPOVER_HEIGHT = 280;
const VIEWPORT_PADDING = 8;

export const AdminFinanceProfitAndLossReportSearchableDropdown: React.FC<AdminSearchableDropdownProps> = ({
  options,
  value,
  onChange,
  placeholder,
  ariaLabel,
  className = '',
  disabled = false,
  testId,
}) => {
  const t = useTranslations('admin_finance_profit_and_loss_report');

  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [prevDisabled, setPrevDisabled] = useState(disabled);
  const [popoverStyle, setPopoverStyle] = useState<CSSProperties | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const portalRef = useRef<HTMLDivElement>(null);
  const activeOptionRef = useRef<HTMLDivElement>(null);
  const listboxId = useId();

  if (disabled !== prevDisabled) {
    setPrevDisabled(disabled);
    if (disabled && isOpen) {
      setIsOpen(false);
      setSearchTerm('');
      setActiveIndex(0);
    }
  }

  const selectedOption = options.find((opt) => opt.value === value);
  const accessibleName = ariaLabel?.trim() || (selectedOption ? selectedOption.label : placeholder?.trim()) || t('searchableDropdown.searchLabel');
  const filteredOptions = options.filter((opt) => opt.label.toLowerCase().includes(searchTerm.toLowerCase()));
  const safeActiveIndex = filteredOptions.length === 0 ? -1 : Math.min(Math.max(0, activeIndex), filteredOptions.length - 1);
  const effectiveOpen = isOpen && !disabled;

  const updatePopoverPosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const width = Math.min(Math.max(rect.width, 160), window.innerWidth - VIEWPORT_PADDING * 2);
    const left = Math.min(Math.max(rect.left, VIEWPORT_PADDING), window.innerWidth - width - VIEWPORT_PADDING);
    const spaceBelow = window.innerHeight - rect.bottom;
    const shouldFlip = spaceBelow < ESTIMATED_POPOVER_HEIGHT && rect.top > spaceBelow;
    setPopoverStyle(
      shouldFlip
        ? { position: 'fixed', left, bottom: Math.max(VIEWPORT_PADDING, window.innerHeight - rect.top + 4), width }
        : { position: 'fixed', left, top: Math.max(VIEWPORT_PADDING, rect.bottom + 4), width },
    );
  }, []);

  useEffect(() => {
    if (!effectiveOpen) return;
    updatePopoverPosition();
    window.addEventListener('resize', updatePopoverPosition);
    window.addEventListener('scroll', updatePopoverPosition, true);
    return () => {
      window.removeEventListener('resize', updatePopoverPosition);
      window.removeEventListener('scroll', updatePopoverPosition, true);
    };
  }, [effectiveOpen, updatePopoverPosition]);

  // EFFECT: Closes popover on outside clicks while preserving interactions inside trigger or portal.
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

  // The combobox retains focus as the user navigates; scroll the active option into view.
  useEffect(() => {
    if (effectiveOpen && safeActiveIndex >= 0) activeOptionRef.current?.scrollIntoView?.({ block: 'nearest' });
  }, [effectiveOpen, safeActiveIndex]);

  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && effectiveOpen) {
        event.preventDefault();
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

  const popover = effectiveOpen && popoverStyle && typeof document !== 'undefined'
    ? createPortal(
      <div
        ref={portalRef}
        style={popoverStyle}
        className="z-40 bg-popover border border-border rounded-lg shadow-popover overflow-hidden motion-safe:transition-opacity motion-safe:duration-fast"
      >
        <div className="p-2 border-b border-border relative">
          <span className="absolute inset-y-0 start-4 flex items-center">
            <Search size={18} className="text-secondary" aria-hidden="true" strokeWidth={2} />
          </span>
          <label htmlFor={`${listboxId}-search`} className="sr-only">{t('searchableDropdown.searchLabel')}</label>
          <input
            id={`${listboxId}-search`}
            type="text"
            role="combobox"
            aria-label={accessibleName}
            aria-autocomplete="list"
            aria-expanded="true"
            aria-controls={listboxId}
            aria-activedescendant={safeActiveIndex >= 0 ? `${listboxId}-option-${safeActiveIndex}` : undefined}
            onKeyDown={(event: React.KeyboardEvent<HTMLInputElement>) => {
              if (event.key === 'ArrowDown') { event.preventDefault(); setActiveIndex((index) => Math.min(index + 1, Math.max(0, filteredOptions.length - 1))); }
              else if (event.key === 'ArrowUp') { event.preventDefault(); setActiveIndex((index) => Math.max(0, index - 1)); }
              else if (event.key === 'Home') { event.preventDefault(); setActiveIndex(0); }
              else if (event.key === 'End') { event.preventDefault(); setActiveIndex(Math.max(0, filteredOptions.length - 1)); }
              else if (event.key === 'Enter') { event.preventDefault(); const option = safeActiveIndex >= 0 ? filteredOptions[safeActiveIndex] : undefined; if (option) handleSelect(option.value); }
            }}
            className="w-full min-h-11 ps-8 pe-4 py-1.5 text-sm bg-input border border-border rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring text-text-primary placeholder:text-secondary motion-safe:transition-all motion-safe:duration-base ease-in-out focus-visible:ring-offset-2 focus-visible:ring-offset-page"
            placeholder={t('searchableDropdown.searchPlaceholder')}
            data-testid={testId ? `${testId}-search` : undefined}
            value={searchTerm}
            onChange={(event: React.ChangeEvent<HTMLInputElement>) => { setSearchTerm(event.target.value); setActiveIndex(0); }}
            autoFocus
          />
        </div>

        <div id={listboxId} className="max-h-60 overflow-y-auto p-1 custom-scrollbar" role="listbox" aria-label={accessibleName} data-testid="admin_navigation-admin-searchable-dropdown-search-3">
          {filteredOptions.length > 0 ? (
            filteredOptions.map((option: AdminSearchableDropdownOption, index) => (
              <div
                key={option.value}
                ref={index === safeActiveIndex ? activeOptionRef : undefined}
                id={`${listboxId}-option-${index}`}
                onMouseEnter={() => setActiveIndex(index)}
                className={`focus-visible:ring-offset-2 focus-visible:ring-offset-page min-w-11 motion-safe:active:scale-95 motion-safe:transition-all motion-safe:duration-base ease-in-out w-full min-h-11 flex items-center justify-between px-3 py-2 text-sm rounded-md text-start cursor-pointer hover:bg-surface-hover text-text-primary ${option.value === value ? 'font-medium' : ''} ${index === safeActiveIndex ? 'bg-surface-hover' : ''}`}
                onClick={() => handleSelect(option.value)}
                tabIndex={-1}
                onMouseDown={(event: React.MouseEvent<HTMLDivElement>) => event.preventDefault()}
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
              {t('searchableDropdown.empty')}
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
        <ChevronDown size={18} className="text-secondary" aria-hidden="true" strokeWidth={2} />
      </button>
      {popover}
    </div>
  );
};
