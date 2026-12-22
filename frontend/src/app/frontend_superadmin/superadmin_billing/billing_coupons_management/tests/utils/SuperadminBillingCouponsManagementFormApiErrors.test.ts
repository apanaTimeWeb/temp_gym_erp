import { StatusCodes } from 'http-status-codes';
import { describe, expect, it, vi } from 'vitest';

import { applySuperadminBillingCouponsManagementFormApiErrors, createSuperadminBillingCouponsFormApiError } from '@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/utils/SuperadminBillingCouponsManagementFormApiErrors';

import type { FieldValues, UseFormSetError } from 'react-hook-form';

describe('SuperadminBillingCouponsManagementFormApiErrors', () => {
  it('maps an allowlisted server field to its field-level message', () => {
    const setError = vi.fn() as unknown as UseFormSetError<FieldValues>;
    const error = createSuperadminBillingCouponsFormApiError({
      message: 'Validation failed',
      statusCode: StatusCodes.BAD_REQUEST,
      validationErrors: [{ field: 'code', message: 'Server rejected this field' }],
    });

    const mapped = applySuperadminBillingCouponsManagementFormApiErrors(error, setError, ['code']);

    expect(mapped).toBe(1);
    expect(setError).toHaveBeenCalledWith('code', { type: 'server', message: 'Server rejected this field' });
  });

  it('does not trust an unrecognized server field path and falls back to root.server', () => {
    const setError = vi.fn() as unknown as UseFormSetError<FieldValues>;
    const error = createSuperadminBillingCouponsFormApiError({
      message: 'Validation failed',
      statusCode: StatusCodes.BAD_REQUEST,
      validationErrors: [{ field: '__proto__.constructor', message: 'Untrusted path' }],
    });

    const mapped = applySuperadminBillingCouponsManagementFormApiErrors(error, setError, ['code']);

    expect(mapped).toBe(0);
    expect(setError).toHaveBeenCalledWith('root.server', { type: 'server', message: 'Validation failed' });
  });
  it('hides raw transport exception details in the root error', () => {
    const setError = vi.fn() as unknown as UseFormSetError<FieldValues>;
    applySuperadminBillingCouponsManagementFormApiErrors(new Error('internal host stack / credential detail'), setError, []);
    expect(setError).toHaveBeenCalledWith('root.server', { type: 'server', message: 'The request could not be completed.' });
  });
  it('masks 5xx backend error messages and drops validation internals', () => {
    const setError = vi.fn() as unknown as UseFormSetError<FieldValues>;
    const error = createSuperadminBillingCouponsFormApiError(
      {
        message: 'Prisma SQL error at coupons.service.ts:29',
        statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
        validationErrors: [{ field: 'code', message: 'SELECT * FROM coupons' }],
      },
      'Safe fallback',
    );
    const mapped = applySuperadminBillingCouponsManagementFormApiErrors(error, setError, ['code'], 'Safe fallback');
    expect(mapped).toBe(0);
    expect(setError).toHaveBeenCalledWith('root.server', { type: 'server', message: 'Safe fallback' });
  });
});
