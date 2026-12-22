import { describe, expect, it } from 'vitest';

import {
  getManagerBusinessSettingsErrorMessage,
  ManagerBusinessSettingsDomainError,
} from '@/app/frontend_manager/manager_dashboard/business_settings/utils/manager_business_settings.domain_error';
import { ManagerBusinessSettingsDisplayValue } from '@/app/frontend_manager/manager_dashboard/business_settings/utils/ManagerBusinessSettingsFormatters';

describe('ManagerBusinessSettingsDisplayValue', () => {
  it('renders missing values with an en dash and preserves valid falsy values', () => {
    expect(ManagerBusinessSettingsDisplayValue(null)).toBe('—');
    expect(ManagerBusinessSettingsDisplayValue(undefined)).toBe('—');
    expect(ManagerBusinessSettingsDisplayValue('')).toBe('—');
    expect(ManagerBusinessSettingsDisplayValue(0)).toBe('0');
    expect(ManagerBusinessSettingsDisplayValue(false)).toBe('False');
    expect(ManagerBusinessSettingsDisplayValue('Available')).toBe('Available');
  });
});

describe('getManagerBusinessSettingsErrorMessage', () => {
  it('surfaces classified domain errors and masks raw JS runtime errors', () => {
    const domainError = new ManagerBusinessSettingsDomainError('Branch code invalid');
    expect(getManagerBusinessSettingsErrorMessage(domainError, 'Safe fallback')).toBe('Branch code invalid');
    expect(getManagerBusinessSettingsErrorMessage(new Error('SQL syntax error'), 'Safe fallback')).toBe('Safe fallback');
    expect(getManagerBusinessSettingsErrorMessage(new TypeError('Failed to fetch'), 'Safe fallback')).toBe('Safe fallback');
  });
});
