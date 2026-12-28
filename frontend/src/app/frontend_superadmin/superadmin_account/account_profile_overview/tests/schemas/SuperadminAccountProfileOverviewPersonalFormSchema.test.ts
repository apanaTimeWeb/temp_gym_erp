// RESPONSIBILITY: Verifies the personal form Zod schema contract for account_profile_overview.
import { describe, expect, it } from 'vitest';

import { personalSchema } from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/schemas/superadmin_account_profile_overview_personal_form.schemas';

describe('personalSchema', () => {
  it('rejects an empty payload at the schema boundary', () => {
    expect(personalSchema.safeParse({}).success).toBe(false);
  });

  it('accepts valid personal profile values and enforces DTO max lengths', () => {
    expect(
      personalSchema.safeParse({
        name: 'Satya Nadella',
        phone: '+91 9876543210',
        timezone: 'Asia/Kolkata',
        language: 'en',
      }).success,
    ).toBe(true);

    expect(
      personalSchema.safeParse({
        name: 'A'.repeat(121),
        phone: '+91 9876543210',
      }).success,
    ).toBe(false);

    expect(
      personalSchema.safeParse({
        name: 'Satya',
        phone: '+91 ' + '9'.repeat(25),
      }).success,
    ).toBe(false);

    expect(
      personalSchema.safeParse({
        name: 'Satya',
        phone: '+91 9876543210',
        timezone: 'Mars/Base',
      }).success,
    ).toBe(false);

    expect(
      personalSchema.safeParse({
        name: 'Satya',
        phone: '+91 9876543210',
        language: 'fr',
      }).success,
    ).toBe(false);
  });
});
