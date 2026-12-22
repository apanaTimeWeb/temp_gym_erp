import { describe, expect, it } from 'vitest';

import * as moduleUnderTest from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/utils/ManagerReferralsRewardsFormatters';

describe('ManagerReferralsRewardsFormatters behavioral contract', () => {
  it('ManagerReferralsRewardsFormatCurrency formats 0-, 2-, and 3-decimal minor-unit currencies through Intl', () => {
    const inr = moduleUnderTest.ManagerReferralsRewardsFormatCurrency(12345, 'INR', 'en-IN');
    expect(inr).toContain('123');
    expect(inr).toContain('45');

    const jpy = moduleUnderTest.ManagerReferralsRewardsFormatCurrency(1200, 'JPY', 'ja-JP');
    expect(jpy).toContain('1,200');
    expect(jpy).not.toContain('.');

    const kwd = moduleUnderTest.ManagerReferralsRewardsFormatCurrency(12345, 'KWD', 'en-US');
    expect(kwd).toContain('12.345');
  });
  it('ManagerReferralsRewardsFormatNumber formats a metric without decimals', () => {
    expect(moduleUnderTest.ManagerReferralsRewardsFormatNumber(123456, 'en-IN')).toBe('1,23,456');
  });
  it('ManagerReferralsRewardsFormatPercent formats percentages', () => {
    expect(moduleUnderTest.ManagerReferralsRewardsFormatPercent(12.5, 'en-IN')).toContain('%');
  });
  it('ManagerReferralsRewardsFormatKpi formats KPI values', () => {
    expect(moduleUnderTest.ManagerReferralsRewardsFormatKpi(1234, 'en-IN')).toBeTruthy();
  });
  it('ManagerReferralsRewardsDisplayValue preserves 0/boolean and returns en-dash for nullish/empty/NaN', () => {
    expect(moduleUnderTest.ManagerReferralsRewardsDisplayValue(null)).toBe('—');
    expect(moduleUnderTest.ManagerReferralsRewardsDisplayValue(undefined)).toBe('—');
    expect(moduleUnderTest.ManagerReferralsRewardsDisplayValue('')).toBe('—');
    expect(moduleUnderTest.ManagerReferralsRewardsDisplayValue(Number.NaN)).toBe('—');
    expect(moduleUnderTest.ManagerReferralsRewardsDisplayValue(0)).toBe('0');
    expect(moduleUnderTest.ManagerReferralsRewardsDisplayValue(false)).toBe('False');
    expect(moduleUnderTest.ManagerReferralsRewardsDisplayValue(true)).toBe('True');
    expect(moduleUnderTest.ManagerReferralsRewardsDisplayValue('Ready')).toBe('Ready');
  });
  it('ManagerReferralsRewardsMaskSensitiveData masks sensitive identifiers by default', () => {
    expect(moduleUnderTest.ManagerReferralsRewardsMaskSensitiveData('9876543210', 'phone')).not.toBe('9876543210');
  });
  it('ManagerReferralsRewardsFormatDate formats a date value', () => {
    expect(moduleUnderTest.ManagerReferralsRewardsFormatDate('2026-01-02', 'en-IN')).not.toBe('—');
  });
  it('ManagerReferralsRewardsFormatDateTime formats a date-time value', () => {
    expect(moduleUnderTest.ManagerReferralsRewardsFormatDateTime('2026-01-02T10:30:00Z', 'en-IN')).not.toBe('—');
  });
});
