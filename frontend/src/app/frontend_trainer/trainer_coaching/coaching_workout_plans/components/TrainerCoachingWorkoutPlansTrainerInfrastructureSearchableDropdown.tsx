// AUTONOMOUS COPY: Module-local, WET-isolated copy of original trainer-infrastructure primitive.
"use client";
// RESPONSIBILITY: Renders a clean opaque popover dropdown for filter and record selectors with keyboard navigation and zero overlap/bleed-through.
import { useState, useRef, useEffect, useId } from 'react';
import { ChevronDown, Check } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { TrainerInfrastructureSearchableDropdownProps } from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/types/TrainerCoachingWorkoutPlansTrainerInfrastructureSearchableDropdownProps';

/**
 * @description Renders an accessible, solid-background selection dropdown without an embedded filter search box.
 */
export default function TrainerInfrastructureSearchableDropdown({
  options,
  value,
  onChange,
  placeholder,
  className = '',
  disabled = false,
  ariaLabel,
  ariaInvalid = false,
  ariaDescribedBy,
  testId,
  id,
}: TrainerInfrastructureSearchableDropdownProps) {
  const t = useTranslations('TRAINER_INFRASTRUCTURE');
  const resolvedPlaceholder = placeholder ?? t('TEXT_SELECT_AN_OPTION');
  const [isOpen, setIsOpen] = useState(false);
  const [activeOptionIndex, setActiveOptionIndex] = useState(-1);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listboxId = `trainer-infrastructure-searchable-dropdown-${useId().replace(/:/g, '')}`;
  const resolvedTestId = testId ?? 'trainer-infrastructure-searchable-dropdown-trigger';

  const selectedOption = options.find((opt) => opt.value === value);
  const effectiveOpen = isOpen && !disabled;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setActiveOptionIndex(-1);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (optionValue: string | number) => {
    onChange(optionValue);
    setIsOpen(false);
    setActiveOptionIndex(-1);
    triggerRef.current?.focus();
  };

  const handleTriggerKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (event.key === 'Escape') {
      if (isOpen) {
        event.preventDefault();
        setIsOpen(false);
        setActiveOptionIndex(-1);
      }
      return;
    }
    if (!isOpen && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      event.preventDefault();
      setIsOpen(true);
      const selectedIdx = options.findIndex((o) => o.value === value);
      setActiveOptionIndex(selectedIdx >= 0 ? selectedIdx : 0);
      return;
    }
    if (!isOpen) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveOptionIndex((index) => (options.length ? Math.min(index + 1, options.length - 1) : -1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveOptionIndex((index) => (options.length ? Math.max(index <= 0 ? 0 : index - 1, 0) : -1));
    } else if (event.key === 'Home' && options.length) {
      event.preventDefault();
      setActiveOptionIndex(0);
    } else if (event.key === 'End' && options.length) {
      event.preventDefault();
      setActiveOptionIndex(options.length - 1);
    } else if (event.key === 'Enter' && options.length && activeOptionIndex >= 0) {
      event.preventDefault();
      const chosen = options[Math.max(0, Math.min(activeOptionIndex, options.length - 1))];
      if (chosen) handleSelect(chosen.value);
    }
  };

  const hasWidthClass = /(?:^|\s)w-/.test(className);
  return (
    <div className={`relative ${effectiveOpen ? 'z-40' : 'z-10'} ${hasWidthClass ? '' : 'w-full'} ${className}`.trim()} ref={dropdownRef}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={effectiveOpen}
        aria-controls={listboxId}
        disabled={disabled}
        aria-label={selectedOption ? (ariaLabel ? `${ariaLabel}: ${selectedOption.label}` : selectedOption.label) : (ariaLabel ?? resolvedPlaceholder)}
        aria-invalid={ariaInvalid}
        aria-describedby={ariaDescribedBy}
        aria-activedescendant={effectiveOpen && activeOptionIndex >= 0 && activeOptionIndex < options.length ? `${listboxId}-option-${activeOptionIndex}` : undefined}
        className={`w-full h-11 min-h-11 bg-input border ${ariaInvalid ? 'border-danger focus-visible:ring-danger' : 'border-border-input focus-visible:ring-focus-ring'} rounded-xl px-3.5 flex items-center justify-between gap-2 cursor-pointer ${disabled ? 'opacity-50 cursor-not-allowed' : ''} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors motion-safe:duration-base`}
        onClick={() => { if (!disabled) { setIsOpen((current) => !current); setActiveOptionIndex(-1); } }}
        onKeyDown={handleTriggerKeyDown}
        data-testid={resolvedTestId}>
        <span className={`text-sm ${!selectedOption ? 'text-text-secondary' : 'text-text-primary'} truncate`}>
          {selectedOption ? selectedOption.label : resolvedPlaceholder}
        </span>
        <ChevronDown size={18} className={`text-text-secondary shrink-0 motion-safe:transition-transform ${effectiveOpen ? 'rotate-180' : ''}`} strokeWidth={2} aria-hidden="true" />
      </button>

      {effectiveOpen && (
        <div className="absolute start-0 end-0 z-40 w-full min-w-44 mt-1.5 bg-popover border border-border rounded-xl shadow-popover overflow-hidden">
          <div id={listboxId} role="listbox" aria-label={ariaLabel ?? t('TEXT_SEARCH_OPTIONS')} className="max-h-60 overflow-y-auto p-1.5 space-y-0.5 bg-popover custom-scrollbar" data-testid={listboxId}>
            {options.length > 0 ? (
              options.map((option, index) => (
                <button
                  id={`${listboxId}-option-${index}`}
                  type="button"
                  role="option"
                  aria-selected={option.value === value}
                  key={option.value}
                  tabIndex={-1}
                  className={`flex min-h-11 w-full items-center justify-between gap-2 px-3 py-2 text-sm rounded-lg cursor-pointer hover:bg-surface-hover motion-safe:transition-colors ${
                    option.value === value ? 'bg-primary-subtle text-primary-text font-semibold' : 'text-text-primary'
                  } ${activeOptionIndex === index ? 'bg-surface-hover' : ''} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring`}
                  onMouseEnter={() => setActiveOptionIndex(index)}
                  onClick={() => handleSelect(option.value)}
                  data-testid={`${testId ?? listboxId}-option-${String(option.value).replace(/[^A-Za-z0-9]+/g, '_').toLowerCase()}`}>
                  <span className="truncate text-start">{option.label}</span>
                  {option.value === value && <Check size={18} className="text-primary-text shrink-0" aria-hidden="true" strokeWidth={2} />}
                </button>
              ))
            ) : (
              <div className="px-3 py-4 text-sm text-center text-text-secondary">{t('TEXT_NO_RESULTS_FOUND')}</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
