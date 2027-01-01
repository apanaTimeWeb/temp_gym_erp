import { beforeEach, describe, expect, it, vi } from 'vitest';
import { StatusCodes } from 'http-status-codes';
import { z } from 'zod';
import { apiFetch } from '@/lib/api';
import { AdminSalesMembershipReportApiResponseError, adminSalesMembershipReportApiFetch, applyAdminSalesMembershipReportApiValidationErrors } from '@/app/frontend_admin/admin_sales/sales_membership_report/utils/AdminSalesMembershipReportApiResponse';

vi.mock('@/lib/api', () => ({ apiFetch: vi.fn() }));

describe('AdminSalesAnalytics API envelope contract', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns a canonical success envelope unchanged', async () => {
    vi.mocked(apiFetch).mockResolvedValue({
      success: true,
      requestId: 'test-success-request',
      message: 'Loaded',
      data: { id: 'record-1' },
    } as never);

    await expect(adminSalesMembershipReportApiFetch<{ id: string }>('/admin/test', { method: 'GET' })).resolves.toMatchObject({
      success: true,
      requestId: 'test-success-request',
      data: { id: 'record-1' },
    });
  });

  it('rejects a canonical failure envelope so success effects cannot run', async () => {
    vi.mocked(apiFetch).mockResolvedValue({
      success: false,
      requestId: 'test-failure-request',
      message: 'Input is invalid',
      data: null,
      errorCode: 'ADMIN_API_VALIDATION_ERROR',
      statusCode: StatusCodes.BAD_REQUEST,
      validationErrors: [{ field: 'name', message: 'Name is required.' }],
    } as never);

    await expect(adminSalesMembershipReportApiFetch('/admin/test', { method: 'POST' })).rejects.toMatchObject({
      name: 'AdminSalesMembershipReportApiResponseError',
      success: false,
      requestId: 'test-failure-request',
      statusCode: StatusCodes.BAD_REQUEST,
      validationErrors: [{ field: 'name', message: 'Name is required.' }],
    });
  });

  it('rejects a malformed failure envelope', async () => {
    vi.mocked(apiFetch).mockResolvedValue({
      success: false,
      message: 'Missing required failure fields',
      data: null,
      errorCode: '',
      statusCode: StatusCodes.BAD_REQUEST,
      requestId: '',
    } as never);

    await expect(adminSalesMembershipReportApiFetch('/admin/test', { method: 'POST' })).rejects.toMatchObject({
      name: 'AdminSalesMembershipReportApiResponseError',
      errorCode: 'INVALID_API_ENVELOPE',
      statusCode: StatusCodes.BAD_GATEWAY,
    });
  });

  it('maps only canonical 400 errors to fields exposed by the current form', () => {
    const setError = vi.fn();
    const error = new AdminSalesMembershipReportApiResponseError({
      success: false,
      requestId: 'test-form-request',
      message: 'Validation failed',
      data: null,
      errorCode: 'ADMIN_API_VALIDATION_ERROR',
      statusCode: StatusCodes.BAD_REQUEST,
      validationErrors: [
        { field: 'name', message: 'A name is required.' },
        { field: 'unknownField', message: 'This field is not part of this form.' },
      ],
    });

    expect(applyAdminSalesMembershipReportApiValidationErrors(error, { name: '' }, setError as never)).toBe(true);
    expect(setError).toHaveBeenCalledTimes(1);
    expect(setError).toHaveBeenCalledWith('name', { type: 'server', message: 'A name is required.' });
  });

  it('does not map non-400 errors to form fields', () => {
    const setError = vi.fn();
    const error = new AdminSalesMembershipReportApiResponseError({
      success: false,
      requestId: 'test-server-request',
      message: 'Service unavailable',
      data: null,
      errorCode: 'ADMIN_API_UNAVAILABLE',
      statusCode: StatusCodes.SERVICE_UNAVAILABLE,
    });

    expect(applyAdminSalesMembershipReportApiValidationErrors(error, { name: '' }, setError as never)).toBe(false);
    expect(setError).not.toHaveBeenCalled();
  });

  it('strips dataSchema before calling apiFetch and rejects invalid schema responses', async () => {
    vi.mocked(apiFetch).mockResolvedValue({
      success: true,
      requestId: 'test-schema-request',
      message: 'Loaded',
      data: { id: 42 },
    } as never);

    await expect(
      adminSalesMembershipReportApiFetch('/admin/test', { method: 'GET', dataSchema: z.object({ id: z.string() }) }),
    ).rejects.toThrow('The server response data does not satisfy the expected schema.');
    expect(apiFetch).toHaveBeenCalledWith('/admin/test', { method: 'GET' });
  });
});
