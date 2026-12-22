import { describe, expect, it } from 'vitest';

import * as moduleUnderTest from '@/app/frontend_manager/manager_sales_billing/store_order_management/utils/ManagerStoreProductsFormatters';

describe('ManagerStoreProductsFormatters behavioral contract', () => {
  it('ManagerStoreProductsFormatCurrency formats 0-, 2-, and 3-decimal minor-unit currencies through Intl', () => {
    const formatted = moduleUnderTest.ManagerStoreProductsFormatCurrency(12345, 'INR', 'en-IN');
    expect(formatted).toContain('123');
    expect(formatted).toContain('45');
    const jpy = moduleUnderTest.ManagerStoreProductsFormatCurrency(1234, 'JPY', 'ja-JP');
    expect(jpy).toContain('1,234');
    expect(jpy).not.toContain('.');
    const kwd = moduleUnderTest.ManagerStoreProductsFormatCurrency(12345, 'KWD', 'en-US');
    expect(kwd).toContain('12.345');
  });
  it('ManagerStoreProductsFormatNumber formats a metric without decimals', () => {
    expect(moduleUnderTest.ManagerStoreProductsFormatNumber(123456, 'en-IN')).toBe('1,23,456');
  });
  it('ManagerStoreProductsFormatPercent formats percentages', () => {
    expect(moduleUnderTest.ManagerStoreProductsFormatPercent(12.5, 'en-IN')).toContain('%');
  });
  it('ManagerStoreProductsFormatKpi formats KPI values', () => {
    expect(moduleUnderTest.ManagerStoreProductsFormatKpi(1234, 'en-IN')).toBeTruthy();
  });
  it('ManagerStoreProductsDisplayValue delegates to displayValue and preserves 0 and booleans', () => {
    expect(moduleUnderTest.ManagerStoreProductsDisplayValue(null)).toBe('—');
    expect(moduleUnderTest.ManagerStoreProductsDisplayValue(undefined)).toBe('—');
    expect(moduleUnderTest.ManagerStoreProductsDisplayValue('   ')).toBe('—');
    expect(moduleUnderTest.ManagerStoreProductsDisplayValue(Number.NaN)).toBe('—');
    expect(moduleUnderTest.ManagerStoreProductsDisplayValue(0)).toBe('0');
    expect(moduleUnderTest.ManagerStoreProductsDisplayValue(false)).toBe('False');
    expect(moduleUnderTest.ManagerStoreProductsDisplayValue(true)).toBe('True');
    expect(moduleUnderTest.ManagerStoreProductsDisplayValue('Ready')).toBe('Ready');
  });
  it('ManagerStoreProductsMaskSensitiveData masks sensitive identifiers by default', () => {
    expect(moduleUnderTest.ManagerStoreProductsMaskSensitiveData('9876543210', 'phone')).not.toBe('9876543210');
  });
  it('ManagerStoreProductsFormatDate formats a date value', () => {
    expect(moduleUnderTest.ManagerStoreProductsFormatDate('2026-01-02', 'en-IN')).not.toBe('—');
  });
  it('ManagerStoreProductsFormatDateTime formats a date-time value', () => {
    expect(moduleUnderTest.ManagerStoreProductsFormatDateTime('2026-01-02T10:30:00Z', 'en-IN')).not.toBe('—');
  });
});
