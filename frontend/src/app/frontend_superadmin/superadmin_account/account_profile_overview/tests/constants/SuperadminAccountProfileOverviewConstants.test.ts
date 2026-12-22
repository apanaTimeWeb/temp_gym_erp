import { describe, expect, it } from 'vitest';

import {
  LANGUAGE_OPTIONS,
  SUPERADMIN_ACCOUNT_PROFILE_DATA_EXPORT_COMPLETION_STATES,
  TIMEZONE_OPTIONS,
} from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/constants/superadmin_account_profile_overview.constants';

describe('account_profile_overview constants', () => {
  it('defines non-empty timezone, language, and export completion constants', () => {
    expect(TIMEZONE_OPTIONS.length).toBeGreaterThan(0);
    expect(LANGUAGE_OPTIONS.length).toBeGreaterThan(0);
    expect(SUPERADMIN_ACCOUNT_PROFILE_DATA_EXPORT_COMPLETION_STATES).toEqual(['idle', 'started', 'completed']);
  });
});
