import { describe, expect, it } from 'vitest';

import * as moduleUnderTest from '@/app/frontend_manager/manager_sales_billing/sales_overview/utils/ManagerSalesOverviewFormatters';

describe('ManagerSalesOverviewFormatters behavioral contract', () => {
  it('ManagerSalesOverviewFormatCurrency formats 0-, 2-, and 3-decimal minor-unit currencies through Intl', () => {
    const formatted = moduleUnderTest.ManagerSalesOverviewFormatCurrency(12345, 'INR', 'en-IN');
    expect(formatted).toContain('123');
    expect(formatted).toContain('45');
    const jpy = moduleUnderTest.ManagerSalesOverviewFormatCurrency(1234, 'JPY', 'ja-JP');
    expect(jpy).toContain('1,234');
    expect(jpy).not.toContain('.');
    const kwd = moduleUnderTest.ManagerSalesOverviewFormatCurrency(12345, 'KWD', 'en-US');
    expect(kwd).toContain('12.345');
  });
  it('ManagerSalesOverviewFormatNumber formats a metric without decimals', () => {
    expect(moduleUnderTest.ManagerSalesOverviewFormatNumber(123456, 'en-IN')).toBe('1,23,456');
  });
  it('ManagerSalesOverviewFormatPercent formats percentages', () => {
    expect(moduleUnderTest.ManagerSalesOverviewFormatPercent(12.5, 'en-IN')).toContain('%');
  });
  it('ManagerSalesOverviewFormatKpi formats KPI values', () => {
    expect(moduleUnderTest.ManagerSalesOverviewFormatKpi(1234, 'en-IN')).toBeTruthy();
  });
  it('ManagerSalesOverviewDisplayValue delegates to displayValue and preserves 0 and booleans', () => {
    expect(moduleUnderTest.ManagerSalesOverviewDisplayValue(null)).toBe('—');
    expect(moduleUnderTest.ManagerSalesOverviewDisplayValue(undefined)).toBe('—');
    expect(moduleUnderTest.ManagerSalesOverviewDisplayValue('   ')).toBe('—');
    expect(moduleUnderTest.ManagerSalesOverviewDisplayValue(Number.NaN)).toBe('—');
    expect(moduleUnderTest.ManagerSalesOverviewDisplayValue(0)).toBe('0');
    expect(moduleUnderTest.ManagerSalesOverviewDisplayValue(false)).toBe('False');
    expect(moduleUnderTest.ManagerSalesOverviewDisplayValue(true)).toBe('True');
    expect(moduleUnderTest.ManagerSalesOverviewDisplayValue('Ready')).toBe('Ready');
  });
  it('ManagerSalesOverviewMaskSensitiveData masks sensitive identifiers by default', () => {
    expect(moduleUnderTest.ManagerSalesOverviewMaskSensitiveData('9876543210', 'phone')).not.toBe('9876543210');
  });
  it('ManagerSalesOverviewFormatDate formats a date value', () => {
    expect(moduleUnderTest.ManagerSalesOverviewFormatDate('2026-01-02', 'en-IN')).not.toBe('—');
  });
  it('ManagerSalesOverviewFormatDateTime formats a date-time value', () => {
    expect(moduleUnderTest.ManagerSalesOverviewFormatDateTime('2026-01-02T10:30:00Z', 'en-IN')).not.toBe('—');
  });
});
