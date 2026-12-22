import { describe, expect, it } from 'vitest';

import * as moduleUnderTest from '@/app/frontend_manager/manager_schedule_personal_training/pt_assignments/utils/ManagerPtAssignmentsFormatters';

describe('ManagerPtAssignmentsFormatters behavioral contract', () => {
  it('ManagerPtAssignmentsFormatCurrency formats minor-unit currency through Intl across 0/2/3-decimal currencies', () => {
    const inr = moduleUnderTest.ManagerPtAssignmentsFormatCurrency(12345, 'INR', 'en-IN');
    expect(inr).toContain('123');
    expect(inr).toContain('45');

    const jpy = moduleUnderTest.ManagerPtAssignmentsFormatCurrency(1500, 'JPY', 'en-US');
    expect(jpy).toContain('1,500');
    expect(jpy).not.toContain('.');

    const kwd = moduleUnderTest.ManagerPtAssignmentsFormatCurrency(12345, 'kwd', 'en-US');
    expect(kwd).toContain('12.345');

    expect(moduleUnderTest.ManagerPtAssignmentsFormatCurrency(Number.NaN, 'INR', 'en-IN')).toBe('—');
  });
  it('ManagerPtAssignmentsFormatNumber formats a metric without decimals and guards NaN', () => {
    expect(moduleUnderTest.ManagerPtAssignmentsFormatNumber(123456, 'en-IN')).toBe('1,23,456');
    expect(moduleUnderTest.ManagerPtAssignmentsFormatNumber(Number.NaN, 'en-IN')).toBe('—');
  });
  it('ManagerPtAssignmentsFormatPercent formats percentages and guards NaN', () => {
    expect(moduleUnderTest.ManagerPtAssignmentsFormatPercent(12.5, 'en-IN')).toContain('%');
    expect(moduleUnderTest.ManagerPtAssignmentsFormatPercent(Number.POSITIVE_INFINITY, 'en-IN')).toBe('—');
  });
  it('ManagerPtAssignmentsFormatKpi formats KPI values and guards NaN', () => {
    expect(moduleUnderTest.ManagerPtAssignmentsFormatKpi(1234, 'en-IN')).toBeTruthy();
    expect(moduleUnderTest.ManagerPtAssignmentsFormatKpi(Number.NaN, 'en-IN')).toBe('—');
  });
  it('ManagerPtAssignmentsDisplayValue preserves 0/false/true and renders en-dash for empty values', () => {
    expect(moduleUnderTest.ManagerPtAssignmentsDisplayValue(null)).toBe('—');
    expect(moduleUnderTest.ManagerPtAssignmentsDisplayValue(undefined)).toBe('—');
    expect(moduleUnderTest.ManagerPtAssignmentsDisplayValue('')).toBe('—');
    expect(moduleUnderTest.ManagerPtAssignmentsDisplayValue(0)).toBe('0');
    expect(moduleUnderTest.ManagerPtAssignmentsDisplayValue(false)).toBe('False');
    expect(moduleUnderTest.ManagerPtAssignmentsDisplayValue(true)).toBe('True');
    expect(moduleUnderTest.ManagerPtAssignmentsDisplayValue('Ready')).toBe('Ready');
  });
  it('ManagerPtAssignmentsMaskSensitiveData masks sensitive identifiers by default', () => {
    expect(moduleUnderTest.ManagerPtAssignmentsMaskSensitiveData('9876543210', 'phone')).not.toBe('9876543210');
  });
  it('ManagerPtAssignmentsFormatDate formats a date value', () => {
    expect(moduleUnderTest.ManagerPtAssignmentsFormatDate('2026-01-02', 'en-IN')).not.toBe('—');
  });
  it('ManagerPtAssignmentsFormatDateTime formats a date-time value', () => {
    expect(moduleUnderTest.ManagerPtAssignmentsFormatDateTime('2026-01-02T10:30:00Z', 'en-IN')).not.toBe('—');
  });
});
