import { describe, expect, it } from 'vitest';

import {
  ManagerCommunicationsCampaignsDisplayValue,
  ManagerCommunicationsCampaignsFormatCurrency,
  ManagerCommunicationsCampaignsMaskSensitiveData,
} from '@/app/frontend_manager/manager_communications/communications_churn_recovery/utils/ManagerCommunicationsChurnRecoveryFormatters';
import {
  getManagerCommunicationsChurnRecoveryErrorMessage,
  ManagerCommunicationsChurnRecoveryDomainError,
} from '@/app/frontend_manager/manager_communications/communications_churn_recovery/utils/manager_communications_churn_recovery.domain_error';

describe('communications_churn_recovery formatters and safe error mapping', () => {
  it('preserves 0 and false in displayValue while returning en-dash for nullish/empty', () => {
    expect(ManagerCommunicationsCampaignsDisplayValue(0)).toBe('0');
    expect(ManagerCommunicationsCampaignsDisplayValue(false)).toBe('False');
    expect(ManagerCommunicationsCampaignsDisplayValue(null)).toBe('—');
    expect(ManagerCommunicationsCampaignsDisplayValue('')).toBe('—');
  });

  it('formats 0, 2, and 3 decimal minor-unit currencies properly', () => {
    expect(ManagerCommunicationsCampaignsFormatCurrency(125050, 'INR', 'en-IN')).toContain('1,250.50');
    expect(ManagerCommunicationsCampaignsFormatCurrency(500, 'JPY', 'en-US')).toContain('500');
    expect(ManagerCommunicationsCampaignsFormatCurrency(1250, 'KWD', 'en-US')).toContain('1.250');
  });

  it('masks sensitive phone numbers cleanly', () => {
    expect(ManagerCommunicationsCampaignsMaskSensitiveData('9876543222', 'phone')).toBe('98****3222');
  });

  it('never leaks raw Error.message to UI and preserves classified domain errors', () => {
    const safeFallback = 'Localized fallback';
    expect(getManagerCommunicationsChurnRecoveryErrorMessage(new Error('SQL syntax error at users'), safeFallback)).toBe(safeFallback);
    expect(
      getManagerCommunicationsChurnRecoveryErrorMessage(
        new ManagerCommunicationsChurnRecoveryDomainError('Rate limit exceeded'),
        safeFallback,
      ),
    ).toBe('Rate limit exceeded');
  });
});
