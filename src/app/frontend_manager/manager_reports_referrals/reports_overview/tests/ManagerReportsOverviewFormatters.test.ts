import { describe, expect, it } from 'vitest';

import * as moduleUnderTest from '@/app/frontend_manager/manager_reports_referrals/reports_overview/utils/ManagerReportsOverviewFormatters';

describe('ManagerReportsOverviewFormatters behavioral contract', () => {
  it('ManagerReportsOverviewFormatCurrency formats 0-, 2-, and 3-decimal minor-unit currencies through Intl', () => {
    const inr = moduleUnderTest.ManagerReportsOverviewFormatCurrency(12345, 'INR', 'en-IN');
    expect(inr).toContain('123');
    expect(inr).toContain('45');
    const jpy = moduleUnderTest.ManagerReportsOverviewFormatCurrency(1234, 'JPY', 'ja-JP');
    expect(jpy).toContain('1,234');
    expect(jpy).not.toContain('.');
    const kwd = moduleUnderTest.ManagerReportsOverviewFormatCurrency(12345, 'KWD', 'en-US');
    expect(kwd).toContain('12.345');
  });
  it('ManagerReportsOverviewFormatNumber formats a metric without decimals', () => {
    expect(moduleUnderTest.ManagerReportsOverviewFormatNumber(123456, 'en-IN')).toBe('1,23,456');
  });
  it('ManagerReportsOverviewFormatPercent formats percentages', () => {
    expect(moduleUnderTest.ManagerReportsOverviewFormatPercent(12.5, 'en-IN')).toContain('12.5');
  });
  it('ManagerReportsOverviewFormatKpi formats KPI values', () => {
    expect(moduleUnderTest.ManagerReportsOverviewFormatKpi(1234, 'en-IN')).toBeTruthy();
  });
  it('ManagerReportsOverviewDisplayValue delegates to displayValue and preserves 0 and booleans', () => {
    expect(moduleUnderTest.ManagerReportsOverviewDisplayValue(null)).toBe('—');
    expect(moduleUnderTest.ManagerReportsOverviewDisplayValue(undefined)).toBe('—');
    expect(moduleUnderTest.ManagerReportsOverviewDisplayValue('   ')).toBe('—');
    expect(moduleUnderTest.ManagerReportsOverviewDisplayValue(Number.NaN)).toBe('—');
    expect(moduleUnderTest.ManagerReportsOverviewDisplayValue(0)).toBe('0');
    expect(moduleUnderTest.ManagerReportsOverviewDisplayValue(false)).toBe('False');
    expect(moduleUnderTest.ManagerReportsOverviewDisplayValue(true)).toBe('True');
    expect(moduleUnderTest.ManagerReportsOverviewDisplayValue('Ready')).toBe('Ready');
  });
  it('ManagerReportsOverviewMaskSensitiveData masks sensitive identifiers by default', () => {
    expect(moduleUnderTest.ManagerReportsOverviewMaskSensitiveData('9876543210', 'phone')).not.toBe('9876543210');
  });
  it('ManagerReportsOverviewFormatDate applies the active locale and safely handles invalid input', () => {
    const english = moduleUnderTest.ManagerReportsOverviewFormatDate('2026-01-02', 'en-IN');
    const hindi = moduleUnderTest.ManagerReportsOverviewFormatDate('2026-01-02', 'hi-IN');
    expect(english).not.toBe('—');
    expect(hindi).not.toBe(english);
    expect(moduleUnderTest.ManagerReportsOverviewFormatDate('not-a-date', 'en-IN')).toBe('—');
  });
  it('ManagerReportsOverviewFormatDateTime applies locale and safely handles invalid input', () => {
    expect(moduleUnderTest.ManagerReportsOverviewFormatDateTime('2026-01-02T10:30:00Z', 'en-IN')).not.toBe('—');
    expect(moduleUnderTest.ManagerReportsOverviewFormatDateTime('invalid', 'en-IN')).toBe('—');
  });
});
