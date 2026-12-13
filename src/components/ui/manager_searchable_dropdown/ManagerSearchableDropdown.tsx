'use client';

import { SearchableDropdown } from '@/components/ui/SearchableDropdown';
import { dropdownCopy } from '@/i18n/shared_dropdown_messages';

export interface ManagerSearchableDropdownOption {
  value: string;
  label: string;
  [key: string]: unknown;
}

export interface ManagerSearchableDropdownProps {
  value?: string;
  onChange?: (value: string) => void;
  options?: ManagerSearchableDropdownOption[];
  placeholder?: string;
  ariaLabel?: string;
  ariaInvalid?: boolean;
  ariaDescribedBy?: string;
  dataTestId?: string;
  'data-testid'?: string;
  disabled?: boolean;
  className?: string;
  id?: string;
}

export default function ManagerSearchableDropdown({
  value,
  onChange,
  options = [],
  placeholder = dropdownCopy.select,
  ariaLabel,
  ariaInvalid,
  ariaDescribedBy,
  dataTestId,
  'data-testid': testIdProp,
  disabled = false,
  className = '',
  id,
}: ManagerSearchableDropdownProps) {
  const selectedOption = options.find((opt) => opt.value === value);
  const effectiveAriaLabel = selectedOption
    ? (ariaLabel ? `${ariaLabel}: ${selectedOption.label}` : selectedOption.label)
    : (ariaLabel || placeholder);

  return (
    <SearchableDropdown
      triggerId={id}
      options={options.map(option => ({
        value: option.value,
        label: option.label,
        disabled: option.disabled === true,
      }))}
      value={value}
      onChange={(nextValue) => onChange?.(nextValue)}
      placeholder={placeholder}
      aria-label={effectiveAriaLabel}
      aria-invalid={ariaInvalid}
      aria-describedby={ariaDescribedBy}
      data-testid={dataTestId || testIdProp}
      disabled={disabled}
      className={className}
    />
  );
}
