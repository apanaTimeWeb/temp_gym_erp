'use client';

import React, { useState, useRef, useEffect, useId } from 'react';
import { ChevronDown, Search, Check } from 'lucide-react';
import { dropdownCopy } from '@/i18n/shared_dropdown_messages';

export interface SearchableDropdownOption<T extends string | number = string> {
  label: string;
  value: T;
  description?: string;
  disabled?: boolean;
  badge?: string;
}

export type SearchableDropdownProps<T extends string | number = string> = Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange'> & {
  options: readonly SearchableDropdownOption<T>[];
  value?: T;
  onChange: (value: T) => void;
  placeholder?: string;
  triggerId?: string;
  disabled?: boolean;
  'aria-label'?: string;
  'aria-labelledby'?: string;
  'aria-invalid'?: boolean | 'true' | 'false';
  'aria-describedby'?: string;
  'data-testid'?: string;
  className?: string;
};

export function SearchableDropdown<T extends string | number = string>({
  options = [],
  value,
  onChange,
  placeholder = dropdownCopy.select,
  triggerId,
  disabled = false,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  'aria-invalid': ariaInvalid,
  'aria-describedby': ariaDescribedBy,
  'data-testid': testId,
  className = '',
  ...rest
}: SearchableDropdownProps<T>) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listboxId = useId();
  const listboxRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find((opt) => opt.value === value);

  const filteredOptions = options.filter((opt) =>
    opt.label.toLowerCase().includes(search.toLowerCase())
  );

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setSearch('');
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    if (searchInputRef.current) searchInputRef.current.focus();
    else (listboxRef.current?.querySelector<HTMLButtonElement>('[role="option"][aria-selected="true"]:not(:disabled)') ?? listboxRef.current?.querySelector<HTMLButtonElement>('[role="option"]:not(:disabled)'))?.focus();
    function handleCaptureEscape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      setIsOpen(false);
      setSearch('');
      triggerRef.current?.focus();
    }
    window.addEventListener('keydown', handleCaptureEscape, true);
    return () => window.removeEventListener('keydown', handleCaptureEscape, true);
  }, [isOpen]);

  const handleSelect = (opt: SearchableDropdownOption<T>) => {
    if (opt.disabled) return;
    onChange(opt.value);
    setIsOpen(false);
    setSearch('');
    triggerRef.current?.focus();
  };

  return (
    <div
      ref={containerRef}
      className={`relative inline-block w-full min-w-0 text-start ${className}`}
      data-testid={testId}
      {...rest}
      onKeyDown={(event) => {
        rest.onKeyDown?.(event);
        if (event.defaultPrevented) return;
        if (event.key === 'Escape' && isOpen) {
          event.preventDefault();
          event.stopPropagation();
          event.nativeEvent.stopImmediatePropagation();
          setIsOpen(false);
          setSearch('');
          triggerRef.current?.focus();
          return;
        }
        if (disabled || !['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
        if (!isOpen) {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            setIsOpen(true);
          }
          return;
        }
        if (event.target === searchInputRef.current && (event.key === 'Home' || event.key === 'End')) return;
        const items = Array.from(listboxRef.current?.querySelectorAll<HTMLButtonElement>('[role="option"]:not(:disabled)') ?? []);
        if (!items.length) return;
        event.preventDefault();
        const index = items.findIndex(item => item === document.activeElement);
        const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : event.key === 'ArrowDown' ? Math.min(items.length - 1, index + 1) : index < 0 ? items.length - 1 : Math.max(0, index - 1);
        items[next]?.focus();
      }}
      onBlur={(event) => {
        rest.onBlur?.(event);
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setIsOpen(false);
          setSearch('');
        }
      }}
    >
      <button
        ref={triggerRef}
        id={triggerId}
        type="button"
        role="combobox"
        disabled={disabled}
        onClick={() => {
          if (isOpen) setSearch('');
          setIsOpen(!isOpen);
        }}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={isOpen ? listboxId : undefined}
        aria-label={ariaLabel || (selectedOption ? selectedOption.label : placeholder)}
        aria-labelledby={ariaLabelledBy}
        aria-invalid={ariaInvalid}
        aria-describedby={ariaDescribedBy}
        className={`flex min-h-11 w-full items-center justify-between gap-2 rounded-lg border border-border bg-input px-3 py-2 text-sm text-text-primary motion-safe:transition-colors hover:border-border-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-50`}
      >
        <span className={`truncate ${selectedOption ? 'text-text-primary font-medium' : 'text-text-secondary'}`}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          size={16}
          strokeWidth={2}
          className={`shrink-0 text-secondary motion-safe:transition-transform ${isOpen ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {isOpen && (
        <div
          className="absolute start-0 top-full z-40 mt-1 max-h-60 w-full min-w-0 overflow-hidden rounded-xl border border-border bg-popover backdrop-blur-md shadow-popover motion-safe:animate-in motion-safe:fade-in-50 motion-safe:zoom-in-95"
        >
          {options.length > 5 && (
            <div className="border-b border-border p-2">
              <div className="relative">
                <Search size={14} strokeWidth={2} className="absolute start-2.5 top-1/2 -translate-y-1/2 text-secondary" aria-hidden="true" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={dropdownCopy.search}
                  aria-label={dropdownCopy.search}
                  className="w-full rounded-md border border-border bg-input min-h-11 py-1.5 pe-3 ps-8 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-focus-ring"
                />
              </div>
            </div>
          )}

          {filteredOptions.length === 0 && <div role="status" className="p-3 text-center text-xs text-text-secondary">{dropdownCopy.empty}</div>}
          <div id={listboxId} ref={listboxRef} role="listbox" aria-label={ariaLabel || placeholder} aria-labelledby={ariaLabelledBy} className="max-h-48 overflow-y-auto p-1">
            {(
              filteredOptions.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <button
                    key={String(opt.value)}
                    type="button"
                    role="option"
                    disabled={opt.disabled}
                    aria-disabled={opt.disabled || undefined}
                    aria-selected={isSelected}
                    onClick={() => handleSelect(opt)}
                    className={`flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-start text-xs focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus-ring motion-safe:transition-colors ${
                      opt.disabled ? 'cursor-not-allowed opacity-50' : 'hover:bg-surface-hover'
                    } ${isSelected ? 'bg-primary-subtle font-semibold text-primary-text' : 'text-text-primary'}`}
                  >
                    <span className="min-w-0 break-words">{opt.label}</span>
                    {isSelected && <Check size={14} strokeWidth={2} className="shrink-0 text-primary" aria-hidden="true" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default SearchableDropdown;

