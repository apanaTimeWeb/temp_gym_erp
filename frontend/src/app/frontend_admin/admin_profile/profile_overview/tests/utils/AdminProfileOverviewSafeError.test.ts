// RESPONSIBILITY: Verifies AdminProfileOverviewSafeError masks 5xx, SQL, HTML, JS/network errors, and stacks while preserving safe plain-text messages.
// DATA FLOW: synthetic error fixtures → getSafeProfileErrorMessage → assertions.

import { describe, expect, it } from 'vitest';
import { StatusCodes } from 'http-status-codes';
import { getSafeProfileErrorMessage } from '@/app/frontend_admin/admin_profile/profile_overview/utils/AdminProfileOverviewSafeError';

describe('getSafeProfileErrorMessage', () => {
  it('returns safe plain-text 4xx or domain error messages', () => {
    expect(getSafeProfileErrorMessage({ statusCode: StatusCodes.BAD_REQUEST, message: 'Phone number is invalid.' })).toBe('Phone number is invalid.');
    expect(getSafeProfileErrorMessage(new Error('Current password is incorrect.'))).toBe('Current password is incorrect.');
  });

  it('masks 5xx, SQL, HTML, JS exceptions, network errors, and stack traces', () => {
    expect(getSafeProfileErrorMessage({ statusCode: StatusCodes.INTERNAL_SERVER_ERROR, message: 'Internal failure' })).toBeNull();
    expect(getSafeProfileErrorMessage(new Error('SELECT password FROM admins'))).toBeNull();
    expect(getSafeProfileErrorMessage(new Error('<img src=x onerror=alert(1)>'))).toBeNull();
    expect(getSafeProfileErrorMessage(new Error('TypeError: x is undefined'))).toBeNull();
    expect(getSafeProfileErrorMessage(new Error('Failed to fetch'))).toBeNull();
    expect(getSafeProfileErrorMessage(new Error('Boom at updateProfile (api.ts:14)'))).toBeNull();
  });

  it('returns null for missing, empty, or oversized messages', () => {
    expect(getSafeProfileErrorMessage(null)).toBeNull();
    expect(getSafeProfileErrorMessage({ message: '   ' })).toBeNull();
    expect(getSafeProfileErrorMessage({ message: 'x'.repeat(201) })).toBeNull();
  });
});
