import { describe, expect, it } from 'vitest';

import * as moduleUnderTest from '@/app/frontend_manager/manager_communications/notifications_inbox/utils/ManagerNotificationsInboxFormatters';
import {
  getManagerNotificationsInboxErrorMessage,
  ManagerNotificationsInboxDomainError,
} from '@/app/frontend_manager/manager_communications/notifications_inbox/utils/manager_notifications_inbox.domain_error';

describe('ManagerNotificationsInboxFormatters behavioral contract', () => {
  it('ManagerNotificationsInboxFormatCurrency formats 0, 2, and 3 decimal minor-unit currencies', () => {
    expect(moduleUnderTest.ManagerNotificationsInboxFormatCurrency(12345, 'INR', 'en-IN')).toContain('123.45');
    expect(moduleUnderTest.ManagerNotificationsInboxFormatCurrency(500, 'JPY', 'en-US')).toContain('500');
    expect(moduleUnderTest.ManagerNotificationsInboxFormatCurrency(1250, 'KWD', 'en-US')).toContain('1.250');
  });
  it('ManagerNotificationsInboxFormatNumber formats a metric without decimals', () => {
    expect(moduleUnderTest.ManagerNotificationsInboxFormatNumber(123456, 'en-IN')).toBe('1,23,456');
  });
  it('ManagerNotificationsInboxFormatPercent formats percentages', () => {
    expect(moduleUnderTest.ManagerNotificationsInboxFormatPercent(12.5, 'en-IN')).toContain('%');
  });
  it('ManagerNotificationsInboxFormatKpi formats KPI values', () => {
    expect(moduleUnderTest.ManagerNotificationsInboxFormatKpi(1234, 'en-IN')).toBeTruthy();
  });
  it('ManagerNotificationsInboxDisplayValue preserves 0/false and returns en-dash for nullish/empty', () => {
    expect(moduleUnderTest.ManagerNotificationsInboxDisplayValue(null)).toBe('—');
    expect(moduleUnderTest.ManagerNotificationsInboxDisplayValue('')).toBe('—');
    expect(moduleUnderTest.ManagerNotificationsInboxDisplayValue(0)).toBe('0');
    expect(moduleUnderTest.ManagerNotificationsInboxDisplayValue(false)).toBe('False');
    expect(moduleUnderTest.ManagerNotificationsInboxDisplayValue('Ready')).toBe('Ready');
  });
  it('ManagerNotificationsInboxMaskSensitiveData masks sensitive identifiers by default', () => {
    expect(moduleUnderTest.ManagerNotificationsInboxMaskSensitiveData('9876543210', 'phone')).toBe('98****3210');
  });
  it('ManagerNotificationsInboxFormatDate formats a date value', () => {
    expect(moduleUnderTest.ManagerNotificationsInboxFormatDate('2026-01-02', 'en-IN')).not.toBe('—');
  });
  it('ManagerNotificationsInboxFormatDateTime formats a date-time value', () => {
    expect(moduleUnderTest.ManagerNotificationsInboxFormatDateTime('2026-01-02T10:30:00Z', 'en-IN')).not.toBe('—');
  });
  it('masks raw JS Error messages and preserves classified domain errors', () => {
    expect(getManagerNotificationsInboxErrorMessage(new Error('DB crash'), 'Safe fallback')).toBe('Safe fallback');
    expect(getManagerNotificationsInboxErrorMessage(new ManagerNotificationsInboxDomainError('Forbidden'), 'Safe fallback')).toBe('Forbidden');
  });
});
