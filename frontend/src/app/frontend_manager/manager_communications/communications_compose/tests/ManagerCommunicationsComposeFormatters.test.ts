import { describe, expect, it } from 'vitest';

import * as moduleUnderTest from '@/app/frontend_manager/manager_communications/communications_compose/utils/ManagerCommunicationsComposeFormatters';
import {
  getManagerCommunicationsComposeErrorMessage,
  ManagerCommunicationsComposeDomainError,
} from '@/app/frontend_manager/manager_communications/communications_compose/utils/manager_communications_compose.domain_error';

describe('ManagerCommunicationsCampaignsFormatters behavioral contract', () => {
  it('ManagerCommunicationsCampaignsFormatCurrency formats 0, 2, and 3 decimal minor-unit currencies', () => {
    expect(moduleUnderTest.ManagerCommunicationsCampaignsFormatCurrency(12345, 'INR', 'en-IN')).toContain('123.45');
    expect(moduleUnderTest.ManagerCommunicationsCampaignsFormatCurrency(500, 'JPY', 'en-US')).toContain('500');
    expect(moduleUnderTest.ManagerCommunicationsCampaignsFormatCurrency(1250, 'KWD', 'en-US')).toContain('1.250');
  });
  it('ManagerCommunicationsCampaignsFormatNumber formats a metric without decimals', () => {
    expect(moduleUnderTest.ManagerCommunicationsCampaignsFormatNumber(123456, 'en-IN')).toBe('1,23,456');
  });
  it('ManagerCommunicationsCampaignsFormatPercent formats percentages', () => {
    expect(moduleUnderTest.ManagerCommunicationsCampaignsFormatPercent(12.5, 'en-IN')).toContain('%');
  });
  it('ManagerCommunicationsCampaignsFormatKpi formats KPI values', () => {
    expect(moduleUnderTest.ManagerCommunicationsCampaignsFormatKpi(1234, 'en-IN')).toBeTruthy();
  });
  it('ManagerCommunicationsCampaignsDisplayValue preserves 0/false and returns en-dash for nullish/empty', () => {
    expect(moduleUnderTest.ManagerCommunicationsCampaignsDisplayValue(null)).toBe('—');
    expect(moduleUnderTest.ManagerCommunicationsCampaignsDisplayValue('')).toBe('—');
    expect(moduleUnderTest.ManagerCommunicationsCampaignsDisplayValue(0)).toBe('0');
    expect(moduleUnderTest.ManagerCommunicationsCampaignsDisplayValue(false)).toBe('False');
    expect(moduleUnderTest.ManagerCommunicationsCampaignsDisplayValue('Ready')).toBe('Ready');
  });
  it('ManagerCommunicationsCampaignsMaskSensitiveData masks sensitive identifiers by default', () => {
    expect(moduleUnderTest.ManagerCommunicationsCampaignsMaskSensitiveData('9876543210', 'phone')).toBe('98****3210');
  });
  it('ManagerCommunicationsCampaignsFormatDate formats a date value', () => {
    expect(moduleUnderTest.ManagerCommunicationsCampaignsFormatDate('2026-01-02', 'en-IN')).not.toBe('—');
  });
  it('ManagerCommunicationsCampaignsFormatDateTime formats a date-time value', () => {
    expect(moduleUnderTest.ManagerCommunicationsCampaignsFormatDateTime('2026-01-02T10:30:00Z', 'en-IN')).not.toBe('—');
  });
  it('masks raw JS Error messages and preserves classified domain errors', () => {
    expect(getManagerCommunicationsComposeErrorMessage(new Error('DB connection reset'), 'Safe fallback')).toBe('Safe fallback');
    expect(getManagerCommunicationsComposeErrorMessage(new ManagerCommunicationsComposeDomainError('Quota reached'), 'Safe fallback')).toBe('Quota reached');
  });
});
