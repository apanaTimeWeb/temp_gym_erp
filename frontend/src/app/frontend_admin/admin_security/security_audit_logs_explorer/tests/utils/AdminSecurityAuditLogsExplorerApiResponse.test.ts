import { StatusCodes } from 'http-status-codes';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { apiFetch } from '@/lib/api';
import { AdminSecurityAuditLogsExplorerApiResponseError, adminAuditLogsExplorerApiFetch, applyAdminSecurityAuditLogsExplorerApiValidationErrors } from '@/app/frontend_admin/admin_security/security_audit_logs_explorer/utils/AdminSecurityAuditLogsExplorerApiResponse';

vi.mock('@/lib/api', () => ({ apiFetch: vi.fn() }));

describe('AdminSecurityAuditLogsExplorer API envelope contract', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns a canonical success envelope unchanged', async () => {
    vi.mocked(apiFetch).mockResolvedValue({
      success: true,
      requestId: 'test-success-request',
      message: 'Loaded',
      data: { id: 'record-1' },
    } as never);

    await expect(adminAuditLogsExplorerApiFetch<{ id: string }>('/admin/test', { method: 'GET' })).resolves.toMatchObject({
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

    await expect(adminAuditLogsExplorerApiFetch('/admin/test', { method: 'POST' })).rejects.toMatchObject({
      name: 'AdminSecurityAuditLogsExplorerApiResponseError',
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

    await expect(adminAuditLogsExplorerApiFetch('/admin/test', { method: 'POST' })).rejects.toMatchObject({
      name: 'AdminSecurityAuditLogsExplorerApiResponseError',
      errorCode: 'INVALID_API_ENVELOPE',
      statusCode: StatusCodes.BAD_GATEWAY,
    });
  });

  it('maps only canonical 400 errors to fields exposed by the current form', () => {
    const setError = vi.fn();
    const error = new AdminSecurityAuditLogsExplorerApiResponseError({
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

    expect(applyAdminSecurityAuditLogsExplorerApiValidationErrors(error, { name: '' }, setError as never)).toBe(true);
    expect(setError).toHaveBeenCalledTimes(1);
    expect(setError).toHaveBeenCalledWith('name', { type: 'server', message: 'A name is required.' });
  });

  it('does not map non-400 errors to form fields', () => {
    const setError = vi.fn();
    const error = new AdminSecurityAuditLogsExplorerApiResponseError({
      success: false,
      requestId: 'test-server-request',
      message: 'Service unavailable',
      data: null,
      errorCode: 'ADMIN_API_UNAVAILABLE',
      statusCode: StatusCodes.SERVICE_UNAVAILABLE,
    });

    expect(applyAdminSecurityAuditLogsExplorerApiValidationErrors(error, { name: '' }, setError as never)).toBe(false);
    expect(setError).not.toHaveBeenCalled();
  });

  it('strips dataSchema from apiFetch options and rejects invalid payloads', async () => {
    vi.mocked(apiFetch).mockResolvedValue({
      success: true,
      requestId: 'test-schema-request',
      message: 'Loaded',
      data: { actors: 'not-an-array' },
    } as never);

    await expect(
      adminAuditLogsExplorerApiFetch('/admin/test', {
        method: 'GET',
        dataSchema: z.object({ actors: z.array(z.string()) }),
      }),
    ).rejects.toMatchObject({
      name: 'AdminSecurityAuditLogsExplorerApiResponseError',
      errorCode: 'INVALID_API_PAYLOAD',
      statusCode: StatusCodes.BAD_GATEWAY,
      requestId: 'test-schema-request',
    });

    expect(vi.mocked(apiFetch)).toHaveBeenCalledWith('/admin/test', { method: 'GET' });
  });
});
