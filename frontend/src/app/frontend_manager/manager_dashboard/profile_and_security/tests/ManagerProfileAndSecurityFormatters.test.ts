import { describe, expect, it } from 'vitest';

import {
  getManagerProfileAndSecurityErrorMessage,
  ManagerProfileAndSecurityDomainError,
} from '@/app/frontend_manager/manager_dashboard/profile_and_security/utils/manager_profile_and_security.domain_error';
import { ManagerProfileAndSecurityDisplayValue } from '@/app/frontend_manager/manager_dashboard/profile_and_security/utils/ManagerProfileAndSecurityFormatters';

describe('ManagerProfileAndSecurityDisplayValue', () => {
  it('renders missing values with an en dash and preserves valid falsy values', () => {
    expect(ManagerProfileAndSecurityDisplayValue(null)).toBe('—');
    expect(ManagerProfileAndSecurityDisplayValue(undefined)).toBe('—');
    expect(ManagerProfileAndSecurityDisplayValue('')).toBe('—');
    expect(ManagerProfileAndSecurityDisplayValue(0)).toBe('0');
    expect(ManagerProfileAndSecurityDisplayValue(false)).toBe('False');
    expect(ManagerProfileAndSecurityDisplayValue('Available')).toBe('Available');
  });
});

describe('getManagerProfileAndSecurityErrorMessage', () => {
  it('surfaces classified domain errors and masks raw JS runtime errors', () => {
    const domainError = new ManagerProfileAndSecurityDomainError('Phone format invalid');
    expect(getManagerProfileAndSecurityErrorMessage(domainError, 'Safe fallback')).toBe('Phone format invalid');
    expect(getManagerProfileAndSecurityErrorMessage(new Error('DB stack trace'), 'Safe fallback')).toBe('Safe fallback');
  });
});
