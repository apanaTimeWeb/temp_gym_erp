import { describe, expect, it } from 'vitest';

import { BILLING_CYCLE_CUSTOM, BILLING_CYCLE_ONE_MONTH, BILLING_CYCLE_THREE_MONTHS } from '@/app/frontend_manager/manager_members/members_directory/constants/manager_members_directory_billing_cycle.constants';
import { ManagerMembersDirectoryCalculateMemberExpiryDate } from '@/app/frontend_manager/manager_members/members_directory/utils/ManagerMembersDirectoryCalculateMemberExpiryDate';

describe('ManagerMembersDirectoryCalculateMemberExpiryDate', () => {
  it('adds a one-month cycle without mutating the input Date', () => {
    const start = new Date('2026-01-15T00:00:00.000Z');
    expect(ManagerMembersDirectoryCalculateMemberExpiryDate(start, BILLING_CYCLE_ONE_MONTH)).toBe('2026-02-15');
    expect(start.toISOString()).toBe('2026-01-15T00:00:00.000Z');
  });

  it('adds multi-month and custom-day cycles', () => {
    expect(ManagerMembersDirectoryCalculateMemberExpiryDate('2026-01-15', BILLING_CYCLE_THREE_MONTHS)).toBe('2026-04-15');
    expect(ManagerMembersDirectoryCalculateMemberExpiryDate('2026-01-15', BILLING_CYCLE_CUSTOM, 10)).toBe('2026-01-25');
  });

  it('preserves legacy billing labels for existing member records', () => {
    expect(ManagerMembersDirectoryCalculateMemberExpiryDate('2026-01-15', 'Monthly')).toBe('2026-02-15');
    expect(ManagerMembersDirectoryCalculateMemberExpiryDate('2026-01-15', 'Quarterly')).toBe('2026-04-15');
    expect(ManagerMembersDirectoryCalculateMemberExpiryDate('2026-01-15', 'Semiannual')).toBe('2026-07-15');
    expect(ManagerMembersDirectoryCalculateMemberExpiryDate('2026-01-15', 'Annual')).toBe('2027-01-15');
  });

  it('clamps month-end dates in UTC without local-timezone drift (BUG-0428)', () => {
    expect(ManagerMembersDirectoryCalculateMemberExpiryDate('2027-01-31', BILLING_CYCLE_ONE_MONTH)).toBe('2027-02-28');
    expect(ManagerMembersDirectoryCalculateMemberExpiryDate('2028-01-31', BILLING_CYCLE_ONE_MONTH)).toBe('2028-02-29');
    expect(ManagerMembersDirectoryCalculateMemberExpiryDate('2027-01-31', 'MONTHLY')).toBe('2027-02-28');
    expect(ManagerMembersDirectoryCalculateMemberExpiryDate(new Date(2027, 0, 31), 'MONTHLY')).toBe('2027-02-28');
  });

  it('supports canonical backend billing cycle enums (BUG-0428)', () => {
    expect(ManagerMembersDirectoryCalculateMemberExpiryDate('2027-01-15', 'MONTHLY')).toBe('2027-02-15');
    expect(ManagerMembersDirectoryCalculateMemberExpiryDate('2027-01-15', 'QUARTERLY')).toBe('2027-04-15');
    expect(ManagerMembersDirectoryCalculateMemberExpiryDate('2027-01-15', 'HALF_YEARLY')).toBe('2027-07-15');
    expect(ManagerMembersDirectoryCalculateMemberExpiryDate('2027-01-15', 'YEARLY')).toBe('2028-01-15');
  });

  it('returns null for an invalid start date', () => {
    expect(ManagerMembersDirectoryCalculateMemberExpiryDate('not-a-date', BILLING_CYCLE_ONE_MONTH)).toBeNull();
    expect(ManagerMembersDirectoryCalculateMemberExpiryDate('2027-02-30', 'MONTHLY')).toBeNull();
  });
});
