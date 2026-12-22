import { describe, expect, it } from 'vitest';

import * as moduleUnderTest from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/utils/ManagerMembershipLifecycleFormatters';

describe('ManagerMembershipLifecycleFormatters behavioral contract', () => {
  it('ManagerMembershipLifecycleFormatCurrency formats 0-, 2-, and 3-decimal minor-unit currencies through Intl', () => {
    const inr = moduleUnderTest.ManagerMembershipLifecycleFormatCurrency(12345, 'INR', 'en-IN');
    expect(inr).toContain('123');
    expect(inr).toContain('45');

    const jpy = moduleUnderTest.ManagerMembershipLifecycleFormatCurrency(1200, 'JPY', 'ja-JP');
    expect(jpy).toContain('1,200');
    expect(jpy).not.toContain('.');

    const kwd = moduleUnderTest.ManagerMembershipLifecycleFormatCurrency(12345, 'KWD', 'en-US');
    expect(kwd).toContain('12.345');
  });
  it('ManagerMembershipLifecycleFormatNumber formats a metric without decimals', () => {
    expect(moduleUnderTest.ManagerMembershipLifecycleFormatNumber(123456, 'en-IN')).toBe('1,23,456');
  });
  it('ManagerMembershipLifecycleFormatPercent formats percentages', () => {
    expect(moduleUnderTest.ManagerMembershipLifecycleFormatPercent(12.5, 'en-IN')).toContain('%');
  });
  it('ManagerMembershipLifecycleFormatKpi formats KPI values', () => {
    expect(moduleUnderTest.ManagerMembershipLifecycleFormatKpi(1234, 'en-IN')).toBeTruthy();
  });
  it('ManagerMembershipLifecycleDisplayValue preserves 0/boolean and returns en-dash for nullish/empty/NaN', () => {
    expect(moduleUnderTest.ManagerMembershipLifecycleDisplayValue(null)).toBe('—');
    expect(moduleUnderTest.ManagerMembershipLifecycleDisplayValue(undefined)).toBe('—');
    expect(moduleUnderTest.ManagerMembershipLifecycleDisplayValue('')).toBe('—');
    expect(moduleUnderTest.ManagerMembershipLifecycleDisplayValue(Number.NaN)).toBe('—');
    expect(moduleUnderTest.ManagerMembershipLifecycleDisplayValue(0)).toBe('0');
    expect(moduleUnderTest.ManagerMembershipLifecycleDisplayValue(false)).toBe('False');
    expect(moduleUnderTest.ManagerMembershipLifecycleDisplayValue(true)).toBe('True');
    expect(moduleUnderTest.ManagerMembershipLifecycleDisplayValue('Ready')).toBe('Ready');
  });
  it('ManagerMembershipLifecycleMaskSensitiveData masks sensitive identifiers by default', () => {
    expect(moduleUnderTest.ManagerMembershipLifecycleMaskSensitiveData('9876543210', 'phone')).not.toBe('9876543210');
  });
  it('ManagerMembershipLifecycleFormatDate formats a date value', () => {
    expect(moduleUnderTest.ManagerMembershipLifecycleFormatDate('2026-01-02', 'en-IN')).not.toBe('—');
  });
  it('ManagerMembershipLifecycleFormatDateTime formats a date-time value', () => {
    expect(moduleUnderTest.ManagerMembershipLifecycleFormatDateTime('2026-01-02T10:30:00Z', 'en-IN')).not.toBe('—');
  });
});
