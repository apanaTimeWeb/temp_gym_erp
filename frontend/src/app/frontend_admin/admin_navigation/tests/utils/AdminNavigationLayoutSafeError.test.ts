// RESPONSIBILITY: Verifies AdminNavigationLayoutSafeError masks 5xx internals, SQL, HTML, JS/network errors, and stacks while preserving safe plain-text messages.
// DATA FLOW: synthetic error fixtures → getSafeNavigationErrorMessage → assertions.

import { describe, expect, it } from 'vitest';
import { StatusCodes } from 'http-status-codes';
import { getSafeNavigationErrorMessage } from '@/app/frontend_admin/admin_navigation/utils/AdminNavigationLayoutSafeError';

describe('getSafeNavigationErrorMessage', () => {
  it('returns safe plain-text domain messages', () => {
    expect(getSafeNavigationErrorMessage({ statusCode: StatusCodes.BAD_REQUEST, message: 'Invalid request payload.' })).toBe('Invalid request payload.');
    expect(getSafeNavigationErrorMessage(new Error('Backend rejected the request.'))).toBe('Backend rejected the request.');
  });

  it('masks 5xx server failures, SQL, HTML, JS exceptions, and stack traces', () => {
    expect(getSafeNavigationErrorMessage({ statusCode: StatusCodes.INTERNAL_SERVER_ERROR, message: 'Database down' })).toBeNull();
    expect(getSafeNavigationErrorMessage({ status: StatusCodes.BAD_GATEWAY, message: 'Upstream failure' })).toBeNull();
    expect(getSafeNavigationErrorMessage(new Error('SELECT * FROM admins WHERE id = 1'))).toBeNull();
    expect(getSafeNavigationErrorMessage(new Error('<script>alert(1)</script>'))).toBeNull();
    expect(getSafeNavigationErrorMessage(new Error('TypeError: Cannot read properties of undefined'))).toBeNull();
    expect(getSafeNavigationErrorMessage(new Error('Failed to fetch'))).toBeNull();
    expect(getSafeNavigationErrorMessage(new Error('Boom at handleSubmit (app.tsx:12)'))).toBeNull();
  });

  it('returns null for missing, empty, or oversized messages', () => {
    expect(getSafeNavigationErrorMessage(null)).toBeNull();
    expect(getSafeNavigationErrorMessage({ message: '   ' })).toBeNull();
    expect(getSafeNavigationErrorMessage({ message: 'x'.repeat(201) })).toBeNull();
  });
});
