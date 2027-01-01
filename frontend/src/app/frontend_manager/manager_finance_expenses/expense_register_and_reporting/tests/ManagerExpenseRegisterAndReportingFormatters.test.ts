import { describe, expect, it } from 'vitest';

import {
  getManagerExpenseRegisterAndReportingErrorMessage,
  ManagerExpenseRegisterAndReportingDomainError,
} from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/utils/manager_expense_register_and_reporting.domain_error';
import * as moduleUnderTest from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/utils/ManagerExpenseRegisterAndReportingFormatters';
import { matchesReceiptMagicBytes } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/components/ManagerExpenseRegisterAndReportingModal';

describe('ManagerExpenseRegisterAndReportingFormatters behavioral contract', () => {
  it('ManagerExpenseRegisterAndReportingFormatCurrency formats minor-unit currency through Intl', () => {
    const formatted = moduleUnderTest.ManagerExpenseRegisterAndReportingFormatCurrency(12345, 'INR', 'en-IN');
    expect(formatted).toContain('123');
    expect(formatted).toContain('45');
  });
  it('ManagerExpenseRegisterAndReportingFormatNumber formats a metric without decimals', () => {
    expect(moduleUnderTest.ManagerExpenseRegisterAndReportingFormatNumber(123456, 'en-IN')).toBe('1,23,456');
  });
  it('ManagerExpenseRegisterAndReportingFormatPercent formats percentages', () => {
    expect(moduleUnderTest.ManagerExpenseRegisterAndReportingFormatPercent(12.5, 'en-IN')).toContain('%');
  });
  it('ManagerExpenseRegisterAndReportingFormatKpi formats KPI values', () => {
    expect(moduleUnderTest.ManagerExpenseRegisterAndReportingFormatKpi(1234, 'en-IN')).toBeTruthy();
  });
  it('ManagerExpenseRegisterAndReportingDisplayValue provides en-dash nullable fallback and preserves 0/false', () => {
    expect(moduleUnderTest.ManagerExpenseRegisterAndReportingDisplayValue(null)).toBe('—');
    expect(moduleUnderTest.ManagerExpenseRegisterAndReportingDisplayValue(0)).toBe('0');
    expect(moduleUnderTest.ManagerExpenseRegisterAndReportingDisplayValue(false)).toBe('False');
    expect(moduleUnderTest.ManagerExpenseRegisterAndReportingDisplayValue('Ready')).toBe('Ready');
  });
  it('getManagerExpenseRegisterAndReportingErrorMessage surfaces domain errors and masks raw JS failures', () => {
    const domainError = new ManagerExpenseRegisterAndReportingDomainError('Duplicate expense');
    expect(getManagerExpenseRegisterAndReportingErrorMessage(domainError, 'Safe fallback')).toBe('Duplicate expense');
    expect(getManagerExpenseRegisterAndReportingErrorMessage(new Error('SQL timeout'), 'Safe fallback')).toBe('Safe fallback');
  });
  it('ManagerExpenseRegisterAndReportingMaskSensitiveData masks sensitive identifiers by default', () => {
    expect(moduleUnderTest.ManagerExpenseRegisterAndReportingMaskSensitiveData('9876543210', 'phone')).not.toBe('9876543210');
  });
  it('ManagerExpenseRegisterAndReportingFormatDate formats a date value', () => {
    expect(moduleUnderTest.ManagerExpenseRegisterAndReportingFormatDate('2026-01-02', 'en-IN')).not.toBe('—');
  });
  it('ManagerExpenseRegisterAndReportingFormatDateTime formats a date-time value', () => {
    expect(moduleUnderTest.ManagerExpenseRegisterAndReportingFormatDateTime('2026-01-02T10:30:00Z', 'en-IN')).not.toBe('—');
  });
  it('uses the requested locale and safely falls back for invalid dates', () => {
    expect(moduleUnderTest.ManagerExpenseRegisterAndReportingFormatDate('not-a-date', 'en-IN')).toBe('—');
    expect(moduleUnderTest.ManagerExpenseRegisterAndReportingFormatDate('2026-01-02', 'en-US')).not.toBe(moduleUnderTest.ManagerExpenseRegisterAndReportingFormatDate('2026-01-02', 'en-IN'));
  });
  it('exports CSV with major-unit decimals (anti-100x) and CWE-1236 formula neutralization', () => {
    const csv = moduleUnderTest.ManagerExpenseRegisterAndReportingBuildCsv([
      { id: '1', title: '=CMD|calc', category: 'Utilities', amount: 300000, date: '2027-01-01', status: 'PENDING', currency: 'INR' },
      { id: '2', title: 'JP Item', category: 'Misc', amount: 3000, date: '2027-01-01', status: 'PAID', currency: 'JPY' },
    ]);
    expect(csv).toContain('"Amount (INR)"');
    expect(csv).toContain('"\'=CMD|calc"');
    expect(csv).toContain('"3000.00","INR"');
    expect(csv).toContain('"3000","JPY"');
  });
  it('verifies receipt magic bytes and rejects spoofed MIME headers', () => {
    expect(matchesReceiptMagicBytes(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d]), 'image/png')).toBe(true);
    expect(matchesReceiptMagicBytes(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]), 'image/jpeg')).toBe(true);
    expect(matchesReceiptMagicBytes(new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]), 'image/webp')).toBe(true);
    expect(matchesReceiptMagicBytes(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]), 'application/pdf')).toBe(true);
    expect(matchesReceiptMagicBytes(new Uint8Array([0x3c, 0x73, 0x63, 0x72, 0x69]), 'image/png')).toBe(false);
    expect(matchesReceiptMagicBytes(new Uint8Array([0x89, 0x50, 0x4e, 0x47]), 'application/pdf')).toBe(false);
  });
});
