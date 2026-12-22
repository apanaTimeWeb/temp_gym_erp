import { StatusCodes } from 'http-status-codes';
import { describe, expect, it, vi } from 'vitest';

import {
  applySuperadminSupportTicketsManagementFormApiErrors,
  createSuperadminSupportTicketsFormApiError,
} from '@/app/frontend_superadmin/superadmin_support/support_tickets_management/utils/SuperadminSupportTicketsManagementFormApiErrors';

import type { FieldPath, FieldValues, UseFormSetError } from 'react-hook-form';

const ALLOWED_REPLY_FIELDS: readonly FieldPath<FieldValues>[] = ['replyText'];

describe('SuperadminSupportTicketsManagementFormApiErrors', () => {
  it('maps an allowlisted server field to its field-level message', () => {
    const setError = vi.fn() as unknown as UseFormSetError<FieldValues>;
    const error = createSuperadminSupportTicketsFormApiError({
      message: 'Validation failed',
      validationErrors: [{ field: 'replyText', message: 'Server rejected this field' }],
    });

    const mapped = applySuperadminSupportTicketsManagementFormApiErrors(error, setError, ALLOWED_REPLY_FIELDS);

    expect(mapped).toBe(1);
    expect(setError).toHaveBeenCalledWith('replyText', { type: 'server', message: 'Server rejected this field' });
  });

  it('does not trust an unrecognized server field path and falls back to root.server', () => {
    const setError = vi.fn() as unknown as UseFormSetError<FieldValues>;
    const error = createSuperadminSupportTicketsFormApiError({
      message: 'Validation failed',
      validationErrors: [{ field: '__proto__.constructor', message: 'Untrusted path' }],
    });

    const mapped = applySuperadminSupportTicketsManagementFormApiErrors(error, setError, ALLOWED_REPLY_FIELDS);

    expect(mapped).toBe(0);
    expect(setError).toHaveBeenCalledWith('root.server', { type: 'server', message: 'Validation failed' });
  });

  it('masks 5xx and SQL/ORM errors and hides raw transport exception details', () => {
    const setError = vi.fn() as unknown as UseFormSetError<FieldValues>;
    applySuperadminSupportTicketsManagementFormApiErrors(new Error('internal host stack / credential detail'), setError, []);
    expect(setError).toHaveBeenCalledWith('root.server', { type: 'server', message: 'The request could not be completed.' });

    const masked = createSuperadminSupportTicketsFormApiError({
      statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
      message: 'SELECT * FROM tickets failed in prisma',
    });
    expect(masked.message).toBe('The request could not be completed.');
  });
});
