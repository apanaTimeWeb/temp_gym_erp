import { beforeEach, describe, expect, it, vi } from 'vitest';
import { StatusCodes } from 'http-status-codes';
import { apiFetch } from '@/lib/api';
import { AdminFinanceOverviewApiResponseError, adminFinanceSummaryApiFetch, applyAdminFinanceOverviewApiValidationErrors } from '@/app/frontend_admin/admin_finance/finance_summary/utils/AdminFinanceSummaryApiResponse';

vi.mock('@/lib/api', () => ({ apiFetch: vi.fn() }));

describe('AdminFinanceOverview API envelope contract', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns a canonical success envelope unchanged', async () => {
    vi.mocked(apiFetch).mockResolvedValue({
      success: true,
      requestId: 'test-success-request',
      message: 'Loaded',
      data: { id: 'record-1' },
    } as never);

    await expect(adminFinanceSummaryApiFetch<{ id: string }>('/admin/test', { method: 'GET' })).resolves.toMatchObject({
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

    await expect(adminFinanceSummaryApiFetch('/admin/test', { method: 'POST' })).rejects.toMatchObject({
      name: 'AdminFinanceOverviewApiResponseError',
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

    await expect(adminFinanceSummaryApiFetch('/admin/test', { method: 'POST' })).rejects.toMatchObject({
      name: 'AdminFinanceOverviewApiResponseError',
      errorCode: 'INVALID_API_ENVELOPE',
      statusCode: StatusCodes.BAD_GATEWAY,
    });
  });

  it('maps only canonical 400 errors to fields exposed by the current form', () => {
    const setError = vi.fn();
    const error = new AdminFinanceOverviewApiResponseError({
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

    expect(applyAdminFinanceOverviewApiValidationErrors(error, { name: '' }, setError as never)).toBe(true);
    expect(setError).toHaveBeenCalledTimes(1);
    expect(setError).toHaveBeenCalledWith('name', { type: 'server', message: 'A name is required.' });
  });

  it('does not map non-400 errors to form fields', () => {
    const setError = vi.fn();
    const error = new AdminFinanceOverviewApiResponseError({
      success: false,
      requestId: 'test-server-request',
      message: 'Service unavailable',
      data: null,
      errorCode: 'ADMIN_API_UNAVAILABLE',
      statusCode: StatusCodes.SERVICE_UNAVAILABLE,
    });

    expect(applyAdminFinanceOverviewApiValidationErrors(error, { name: '' }, setError as never)).toBe(false);
    expect(setError).not.toHaveBeenCalled();
  });
  it.each([null, undefined])('rejects nullish success payload %s without a false success', async (badData) => {
    vi.mocked(apiFetch).mockResolvedValue({ success: true, requestId: 'nullish-data', message: 'Loaded', data: badData } as never);
    await expect(adminFinanceSummaryApiFetch('/admin/test', { method: 'GET' })).rejects.toMatchObject({
      name: 'AdminFinanceOverviewApiResponseError', errorCode: 'INVALID_API_ENVELOPE', statusCode: StatusCodes.BAD_GATEWAY,
    });
  });

  it.each([[0], [false], [''], [[]]])('preserves non-nullish success payload %s', async (validData) => {
    vi.mocked(apiFetch).mockResolvedValue({ success: true, requestId: 'valid-falsy', message: 'Loaded', data: validData } as never);
    await expect(adminFinanceSummaryApiFetch('/admin/test', { method: 'GET' })).resolves.toMatchObject({
      success: true, requestId: 'valid-falsy', data: validData,
    });
  });

});
