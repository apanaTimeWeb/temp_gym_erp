import { beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { apiFetch } from '@/lib/api';
import { announcementSchema } from '@/app/frontend_admin/admin_communication/communication_notices_and_announcements/schemas/AdminCommunicationNoticesAndAnnouncementsSchemas';
import { AdminCommunicationNoticesAndAnnouncementsApiResponseError, adminAnnouncementsManagementApiFetch, applyAdminCommunicationNoticesAndAnnouncementsApiValidationErrors } from '@/app/frontend_admin/admin_communication/communication_notices_and_announcements/utils/AdminCommunicationNoticesAndAnnouncementsApiResponse';

vi.mock('@/lib/api', () => ({ apiFetch: vi.fn() }));

describe('AdminCommunicationNoticesAndAnnouncements API envelope contract', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns a canonical success envelope unchanged', async () => {
    vi.mocked(apiFetch).mockResolvedValue({
      success: true,
      requestId: 'test-success-request',
      message: 'Loaded',
      data: { id: 'record-1' },
    } as never);

    await expect(adminAnnouncementsManagementApiFetch<{ id: string }>('/admin/test', { method: 'GET' })).resolves.toMatchObject({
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
      statusCode: 400,
      validationErrors: [{ field: 'name', message: 'Name is required.' }],
    } as never);

    await expect(adminAnnouncementsManagementApiFetch('/admin/test', { method: 'POST' })).rejects.toMatchObject({
      name: 'AdminCommunicationNoticesAndAnnouncementsApiResponseError',
      success: false,
      requestId: 'test-failure-request',
      statusCode: 400,
      validationErrors: [{ field: 'name', message: 'Name is required.' }],
    });
  });

  it('rejects a malformed failure envelope', async () => {
    vi.mocked(apiFetch).mockResolvedValue({
      success: false,
      message: 'Missing required failure fields',
      data: null,
      errorCode: '',
      statusCode: 400,
      requestId: '',
    } as never);

    await expect(adminAnnouncementsManagementApiFetch('/admin/test', { method: 'POST' })).rejects.toMatchObject({
      name: 'AdminCommunicationNoticesAndAnnouncementsApiResponseError',
      errorCode: 'INVALID_API_ENVELOPE',
      statusCode: 502,
    });
  });

  it('maps only canonical 400 errors to fields exposed by the current form', () => {
    const setError = vi.fn();
    const error = new AdminCommunicationNoticesAndAnnouncementsApiResponseError({
      success: false,
      requestId: 'test-form-request',
      message: 'Validation failed',
      data: null,
      errorCode: 'ADMIN_API_VALIDATION_ERROR',
      statusCode: 400,
      validationErrors: [
        { field: 'name', message: 'A name is required.' },
        { field: 'unknownField', message: 'This field is not part of this form.' },
      ],
    });

    expect(applyAdminCommunicationNoticesAndAnnouncementsApiValidationErrors(error, { name: '' }, setError as never)).toBe(true);
    expect(setError).toHaveBeenCalledTimes(1);
    expect(setError).toHaveBeenCalledWith('name', { type: 'server', message: 'A name is required.' });
  });

  it('does not map non-400 errors to form fields', () => {
    const setError = vi.fn();
    const error = new AdminCommunicationNoticesAndAnnouncementsApiResponseError({
      success: false,
      requestId: 'test-server-request',
      message: 'Service unavailable',
      data: null,
      errorCode: 'ADMIN_API_UNAVAILABLE',
      statusCode: 503,
    });

    expect(applyAdminCommunicationNoticesAndAnnouncementsApiValidationErrors(error, { name: '' }, setError as never)).toBe(false);
    expect(setError).not.toHaveBeenCalled();
  });

  it('validates transforming dataSchema exactly once without forwarding it to apiFetch', async () => {
    vi.mocked(apiFetch).mockResolvedValue({
      success: true,
      requestId: 'test-nullable-expiry',
      message: 'Loaded',
      data: [{
        id: '30092d3a-d507-4b39-bf8f-ba0a8d289e52',
        title: 'Broadcast Notice',
        body: 'Body text',
        priority: 'HIGH',
        status: 'ACTIVE',
        audience: ['ALL'],
        gymIds: [],
        gymNames: [],
        publishedAt: '2027-01-02T07:29:31.769Z',
        expiresAt: null,
        createdBy: 'Platform Superadmin',
        createdAt: '2027-01-02T07:29:31.769Z',
        viewCount: 0,
        acknowledgedCount: 0,
        isPinned: true,
      }],
    } as never);

    const res = await adminAnnouncementsManagementApiFetch('/admin/announcements', {
      method: 'GET',
      dataSchema: z.array(announcementSchema),
    });
    expect(vi.mocked(apiFetch)).toHaveBeenCalledWith('/admin/announcements', { method: 'GET' });
    expect(res.data[0]?.expiresAt).toBe('');
  });
});
