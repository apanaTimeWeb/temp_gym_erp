import { describe, expect, it } from 'vitest';

import * as moduleUnderTest from '@/app/frontend_manager/manager_maintenance/maintenance_requests/utils/ManagerMaintenanceRequestsFormatters';

describe('ManagerMaintenanceRequestsFormatters behavioral contract', () => {
  it('ManagerMaintenanceRequestsFormatCurrency formats 0-, 2-, and 3-decimal minor-unit currencies through Intl', () => {
    const inr = moduleUnderTest.ManagerMaintenanceRequestsFormatCurrency(12345, 'INR', 'en-IN');
    expect(inr).toContain('123');
    expect(inr).toContain('45');

    const jpy = moduleUnderTest.ManagerMaintenanceRequestsFormatCurrency(1200, 'JPY', 'ja-JP');
    expect(jpy).toContain('1,200');
    expect(jpy).not.toContain('.');

    const kwd = moduleUnderTest.ManagerMaintenanceRequestsFormatCurrency(12345, 'KWD', 'en-US');
    expect(kwd).toContain('12.345');
  });

  it('ManagerMaintenanceRequestsFormatNumber formats a metric without decimals', () => {
    expect(moduleUnderTest.ManagerMaintenanceRequestsFormatNumber(123456, 'en-IN')).toBe('1,23,456');
  });

  it('ManagerMaintenanceRequestsFormatPercent formats percentages', () => {
    expect(moduleUnderTest.ManagerMaintenanceRequestsFormatPercent(12.5, 'en-IN')).toContain('%');
  });

  it('ManagerMaintenanceRequestsFormatKpi formats KPI values', () => {
    expect(moduleUnderTest.ManagerMaintenanceRequestsFormatKpi(1234, 'en-IN')).toBeTruthy();
  });

  it('ManagerMaintenanceRequestsDisplayValue preserves 0/boolean and returns en-dash for nullish/empty/NaN', () => {
    expect(moduleUnderTest.ManagerMaintenanceRequestsDisplayValue(null)).toBe('—');
    expect(moduleUnderTest.ManagerMaintenanceRequestsDisplayValue(undefined)).toBe('—');
    expect(moduleUnderTest.ManagerMaintenanceRequestsDisplayValue('')).toBe('—');
    expect(moduleUnderTest.ManagerMaintenanceRequestsDisplayValue(Number.NaN)).toBe('—');
    expect(moduleUnderTest.ManagerMaintenanceRequestsDisplayValue(0)).toBe('0');
    expect(moduleUnderTest.ManagerMaintenanceRequestsDisplayValue(false)).toBe('False');
    expect(moduleUnderTest.ManagerMaintenanceRequestsDisplayValue(true)).toBe('True');
    expect(moduleUnderTest.ManagerMaintenanceRequestsDisplayValue('Ready')).toBe('Ready');
  });

  it('ManagerMaintenanceRequestsMaskSensitiveData masks sensitive identifiers by default', () => {
    expect(moduleUnderTest.ManagerMaintenanceRequestsMaskSensitiveData('9876543210', 'phone')).not.toBe('9876543210');
  });

  it('ManagerMaintenanceRequestsFormatDate formats a date value', () => {
    expect(moduleUnderTest.ManagerMaintenanceRequestsFormatDate('2026-01-02', 'en-IN')).not.toBe('—');
  });

  it('ManagerMaintenanceRequestsFormatDateTime formats a date-time value', () => {
    expect(moduleUnderTest.ManagerMaintenanceRequestsFormatDateTime('2026-01-02T10:30:00Z', 'en-IN')).not.toBe('—');
  });
});
