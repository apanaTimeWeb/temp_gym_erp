import { StatusCodes } from 'http-status-codes';
import { describe, expect, it, vi } from 'vitest';

import { applySuperadminBillingInvoicesManagementFormApiErrors, createSuperadminBillingInvoicesManagementFormApiError } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/utils/SuperadminBillingInvoicesManagementFormApiErrors';

import type { FieldValues, UseFormSetError } from 'react-hook-form';

describe('SuperadminBillingInvoicesManagementFormApiErrors', () => {
  it('maps an allowlisted server field to its field-level message', () => {
    const setError = vi.fn() as unknown as UseFormSetError<FieldValues>;
    const error = createSuperadminBillingInvoicesManagementFormApiError({
      message: 'Validation failed',
      statusCode: StatusCodes.BAD_REQUEST,
      validationErrors: [{ field: 'amount', message: 'Server rejected this field' }],
    });

    const mapped = applySuperadminBillingInvoicesManagementFormApiErrors(error, setError, ['amount']);

    expect(mapped).toBe(1);
    expect(setError).toHaveBeenCalledWith('amount', { type: 'server', message: 'Server rejected this field' });
  });

  it('does not trust an unrecognized server field path and falls back to root.server', () => {
    const setError = vi.fn() as unknown as UseFormSetError<FieldValues>;
    const error = createSuperadminBillingInvoicesManagementFormApiError({
      message: 'Validation failed',
      statusCode: StatusCodes.BAD_REQUEST,
      validationErrors: [{ field: '__proto__.constructor', message: 'Untrusted path' }],
    });

    const mapped = applySuperadminBillingInvoicesManagementFormApiErrors(error, setError, ['amount']);

    expect(mapped).toBe(0);
    expect(setError).toHaveBeenCalledWith('root.server', { type: 'server', message: 'Validation failed' });
  });
  it('hides raw transport exception details in the root error', () => {
    const setError = vi.fn() as unknown as UseFormSetError<FieldValues>;
    applySuperadminBillingInvoicesManagementFormApiErrors(new Error('internal host stack / credential detail'), setError, []);
    expect(setError).toHaveBeenCalledWith('root.server', { type: 'server', message: 'The request could not be completed.' });
  });
  it('masks 5xx backend error messages and drops validation internals', () => {
    const setError = vi.fn() as unknown as UseFormSetError<FieldValues>;
    const error = createSuperadminBillingInvoicesManagementFormApiError(
      {
        message: 'Prisma SQL error at invoice.repo.ts:55',
        statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
        validationErrors: [{ field: 'amount', message: 'SELECT * FROM invoices' }],
      },
      'Safe fallback',
    );
    const mapped = applySuperadminBillingInvoicesManagementFormApiErrors(error, setError, ['amount'], 'Safe fallback');
    expect(mapped).toBe(0);
    expect(setError).toHaveBeenCalledWith('root.server', { type: 'server', message: 'Safe fallback' });
  });
});
