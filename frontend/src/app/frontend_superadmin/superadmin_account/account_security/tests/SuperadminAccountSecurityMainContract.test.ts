import { describe, it, expect } from 'vitest';
import {
  SUPERADMIN_ACCOUNT_SECURITY_API,
  SUPERADMIN_ACCOUNT_SECURITY_ROUTES,
} from '@/app/frontend_superadmin/superadmin_account/account_security/config/superadmin_account_security.url_config';

describe('account_security frozen backend contract', () => {
  it('retains strict 1:1 profile security endpoints', () => {
    expect(SUPERADMIN_ACCOUNT_SECURITY_API).toEqual({
      BASE: '/api/v1/superadmin/profile/security',
      PASSWORD: '/api/v1/superadmin/profile/password',
      TWO_FACTOR: '/api/v1/superadmin/profile/2fa',
    });
  });

  it('retains canonical routes for account_security and sibling navigation', () => {
    expect(SUPERADMIN_ACCOUNT_SECURITY_ROUTES).toEqual({
      MAIN: '/frontend_superadmin/superadmin_account/account_security',
      PROFILE_OVERVIEW: '/frontend_superadmin/superadmin_account/account_profile_overview',
    });
  });
});
