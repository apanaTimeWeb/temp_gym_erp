import { describe, expect, it } from 'vitest';

import * as moduleUnderTest from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/utils/ManagerStaffPayrollAndAttendanceFormatters';

describe('ManagerStaffPayrollAndAttendanceFormatters behavioral contract', () => {
  it('ManagerStaffPayrollAndAttendanceFormatCurrency formats minor-unit currency across 0/2/3-decimal currencies and guards NaN', () => {
    const inr = moduleUnderTest.ManagerStaffPayrollAndAttendanceFormatCurrency(12345, 'INR', 'en-IN');
    expect(inr).toContain('123');
    expect(inr).toContain('45');

    const jpy = moduleUnderTest.ManagerStaffPayrollAndAttendanceFormatCurrency(1500, 'JPY', 'en-US');
    expect(jpy).toContain('1,500');
    expect(jpy).not.toContain('.');

    const kwd = moduleUnderTest.ManagerStaffPayrollAndAttendanceFormatCurrency(12345, 'kwd', 'en-US');
    expect(kwd).toContain('12.345');

    expect(moduleUnderTest.ManagerStaffPayrollAndAttendanceFormatCurrency(Number.NaN, 'INR', 'en-IN')).toBe('—');
  });
  it('ManagerStaffPayrollAndAttendanceFormatNumber formats a metric without decimals and guards NaN', () => {
    expect(moduleUnderTest.ManagerStaffPayrollAndAttendanceFormatNumber(123456, 'en-IN')).toBe('1,23,456');
    expect(moduleUnderTest.ManagerStaffPayrollAndAttendanceFormatNumber(Number.NaN, 'en-IN')).toBe('—');
  });
  it('ManagerStaffPayrollAndAttendanceFormatPercent formats percentages and guards NaN', () => {
    expect(moduleUnderTest.ManagerStaffPayrollAndAttendanceFormatPercent(12.5, 'en-IN')).toContain('%');
    expect(moduleUnderTest.ManagerStaffPayrollAndAttendanceFormatPercent(Number.POSITIVE_INFINITY, 'en-IN')).toBe('—');
  });
  it('ManagerStaffPayrollAndAttendanceFormatKpi formats KPI values and guards NaN', () => {
    expect(moduleUnderTest.ManagerStaffPayrollAndAttendanceFormatKpi(1234, 'en-IN')).toBeTruthy();
    expect(moduleUnderTest.ManagerStaffPayrollAndAttendanceFormatKpi(Number.NaN, 'en-IN')).toBe('—');
  });
  it('ManagerStaffPayrollAndAttendanceDisplayValue preserves 0/False/True and renders en-dash for empty values', () => {
    expect(moduleUnderTest.ManagerStaffPayrollAndAttendanceDisplayValue(null)).toBe('—');
    expect(moduleUnderTest.ManagerStaffPayrollAndAttendanceDisplayValue(undefined)).toBe('—');
    expect(moduleUnderTest.ManagerStaffPayrollAndAttendanceDisplayValue('')).toBe('—');
    expect(moduleUnderTest.ManagerStaffPayrollAndAttendanceDisplayValue(0)).toBe('0');
    expect(moduleUnderTest.ManagerStaffPayrollAndAttendanceDisplayValue(false)).toBe('False');
    expect(moduleUnderTest.ManagerStaffPayrollAndAttendanceDisplayValue(true)).toBe('True');
    expect(moduleUnderTest.ManagerStaffPayrollAndAttendanceDisplayValue('Ready')).toBe('Ready');
  });
  it('ManagerStaffPayrollAndAttendanceMaskSensitiveData masks sensitive identifiers by default', () => {
    expect(moduleUnderTest.ManagerStaffPayrollAndAttendanceMaskSensitiveData('9876543210', 'phone')).not.toBe('9876543210');
    expect(moduleUnderTest.ManagerStaffPayrollAndAttendanceMaskSensitiveData('anuj@example.com', 'email')).not.toBe('anuj@example.com');
    expect(moduleUnderTest.ManagerStaffPayrollAndAttendanceMaskSensitiveData('123456789012', 'identifier')).not.toBe('123456789012');
  });
  it('ManagerStaffPayrollAndAttendanceFormatDate formats a date value', () => {
    expect(moduleUnderTest.ManagerStaffPayrollAndAttendanceFormatDate('2026-01-02', 'en-IN')).not.toBe('—');
  });
  it('ManagerStaffPayrollAndAttendanceFormatDateTime formats a date-time value', () => {
    expect(moduleUnderTest.ManagerStaffPayrollAndAttendanceFormatDateTime('2026-01-02T10:30:00Z', 'en-IN')).not.toBe('—');
  });
});
