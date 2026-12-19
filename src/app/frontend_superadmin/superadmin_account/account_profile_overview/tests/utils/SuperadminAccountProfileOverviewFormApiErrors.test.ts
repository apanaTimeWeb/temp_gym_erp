import { StatusCodes } from 'http-status-codes';
import { describe, expect, it, vi } from 'vitest';

import {
  applySuperadminAccountProfileOverviewFormApiErrors,
  createSuperadminAccountProfileOverviewFormApiError,
  getSafeSuperadminAccountProfileOverviewErrorMessage,
} from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/utils/SuperadminAccountProfileOverviewFormApiErrors';

import type { UseFormSetError } from 'react-hook-form';

interface TestFormValues {
  name: string;
  phone: string;
}

describe('SuperadminAccountProfileOverviewFormApiErrors', () => {
  it('maps an allowlisted server field to its field-level message', () => {
    const setError = vi.fn() as unknown as UseFormSetError<TestFormValues>;
    const error = createSuperadminAccountProfileOverviewFormApiError({
      message: 'Validation failed',
      statusCode: StatusCodes.BAD_REQUEST,
      validationErrors: [{ field: 'name', message: 'Server rejected this field' }],
    });

    const mapped = applySuperadminAccountProfileOverviewFormApiErrors(error, setError, ['name']);

    expect(mapped).toBe(1);
    expect(setError).toHaveBeenCalledWith('name', { type: 'server', message: 'Server rejected this field' });
  });

  it('does not trust an unrecognized server field path and falls back to root.server', () => {
    const setError = vi.fn() as unknown as UseFormSetError<TestFormValues>;
    const error = createSuperadminAccountProfileOverviewFormApiError({
      message: 'Validation failed',
      statusCode: StatusCodes.BAD_REQUEST,
      validationErrors: [{ field: '__proto__.constructor', message: 'Untrusted path' }],
    });

    const mapped = applySuperadminAccountProfileOverviewFormApiErrors(error, setError, ['name']);

    expect(mapped).toBe(0);
    expect(setError).toHaveBeenCalledWith('root.server', { type: 'server', message: 'Validation failed' });
  });

  it('hides raw transport exception details in the root error', () => {
    const setError = vi.fn() as unknown as UseFormSetError<TestFormValues>;
    applySuperadminAccountProfileOverviewFormApiErrors(
      new Error('internal host stack / credential detail'),
      setError,
      [],
    );
    expect(setError).toHaveBeenCalledWith('root.server', {
      type: 'server',
      message: 'The request could not be completed.',
    });
  });

  it('masks 5xx backend error messages and stack-like strings with the safe fallback', () => {
    const serverError = createSuperadminAccountProfileOverviewFormApiError(
      {
        message: 'SQLSTATE[42P01] relation users missing at handler.ts (12:4)',
        statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
      },
      'Safe fallback',
    );
    expect(serverError.message).toBe('Safe fallback');
    expect(getSafeSuperadminAccountProfileOverviewErrorMessage(serverError, 'Safe fallback')).toBe('Safe fallback');

    const unsafe400 = createSuperadminAccountProfileOverviewFormApiError(
      {
        message: 'TypeError: Cannot read properties of undefined',
        statusCode: StatusCodes.BAD_REQUEST,
      },
      'Safe fallback',
    );
    expect(unsafe400.message).toBe('Safe fallback');
  });
});
