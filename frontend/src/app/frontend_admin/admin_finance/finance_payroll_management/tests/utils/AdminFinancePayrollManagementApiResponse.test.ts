import { z } from 'zod';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiFetch } from '@/lib/api';
import { AdminFinancePayrollManagementApiResponseError, adminFinancePayrollManagementApiFetch, applyAdminFinancePayrollManagementApiValidationErrors } from '@/app/frontend_admin/admin_finance/finance_payroll_management/utils/AdminFinancePayrollManagementApiResponse';
import { staffSchema } from '@/app/frontend_admin/admin_finance/finance_payroll_management/schemas/AdminFinancePayrollManagementSchemas';

vi.mock('@/lib/api', () => ({ apiFetch: vi.fn() }));

describe('AdminFinancePayrollManagement API envelope contract', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns a canonical success envelope unchanged', async () => {
    vi.mocked(apiFetch).mockResolvedValue({
      success: true,
      requestId: 'test-success-request',
      message: 'Loaded',
      data: { id: 'record-1' },
    } as never);

    await expect(adminFinancePayrollManagementApiFetch<{ id: string }>('/admin/test', { method: 'GET' })).resolves.toMatchObject({
      success: true,
      requestId: 'test-success-request',
      data: { id: 'record-1' },
    });
  });

  it.each([null, undefined])('rejects nullish success data %s', async (data) => {
    vi.mocked(apiFetch).mockResolvedValue({ success: true, requestId: 'nullish', message: 'Loaded', data } as never);
    await expect(adminFinancePayrollManagementApiFetch('/admin/test')).rejects.toMatchObject({
      name: 'AdminFinancePayrollManagementApiResponseError', errorCode: 'INVALID_API_ENVELOPE', statusCode: 502,
    });
  });

  it.each([0, false, '', []])('preserves valid non-nullish values %s', async (data) => {
    vi.mocked(apiFetch).mockResolvedValue({ success: true, requestId: 'valid-falsy', message: 'Loaded', data } as never);
    await expect(adminFinancePayrollManagementApiFetch('/admin/test')).resolves.toMatchObject({ success: true, data });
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

    await expect(adminFinancePayrollManagementApiFetch('/admin/test', { method: 'POST' })).rejects.toMatchObject({
      name: 'AdminFinancePayrollManagementApiResponseError',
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

    await expect(adminFinancePayrollManagementApiFetch('/admin/test', { method: 'POST' })).rejects.toMatchObject({
      name: 'AdminFinancePayrollManagementApiResponseError',
      errorCode: 'INVALID_API_ENVELOPE',
      statusCode: 502,
    });
  });

  it('maps only canonical 400 errors to fields exposed by the current form', () => {
    const setError = vi.fn();
    const error = new AdminFinancePayrollManagementApiResponseError({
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

    expect(applyAdminFinancePayrollManagementApiValidationErrors(error, { name: '' }, setError as never)).toBe(true);
    expect(setError).toHaveBeenCalledTimes(1);
    expect(setError).toHaveBeenCalledWith('name', { type: 'server', message: 'A name is required.' });
  });

  it('does not map non-400 errors to form fields', () => {
    const setError = vi.fn();
    const error = new AdminFinancePayrollManagementApiResponseError({
      success: false,
      requestId: 'test-server-request',
      message: 'Service unavailable',
      data: null,
      errorCode: 'ADMIN_API_UNAVAILABLE',
      statusCode: 503,
    });

    expect(applyAdminFinancePayrollManagementApiValidationErrors(error, { name: '' }, setError as never)).toBe(false);
    expect(setError).not.toHaveBeenCalled();
  });

  it('rejects response payloads that fail dataSchema runtime Zod validation', async () => {
    vi.mocked(apiFetch).mockResolvedValue({
      success: true,
      requestId: 'bad-schema-payload',
      message: 'Loaded',
      data: { payrolls: 'invalid' },
    } as never);

    await expect(
      adminFinancePayrollManagementApiFetch('/api/v1/admin/hr/payrolls', {
        method: 'GET',
        dataSchema: z.object({ payrolls: z.array(z.string()) }),
      }),
    ).rejects.toMatchObject({
      name: 'AdminFinancePayrollManagementApiResponseError',
      errorCode: 'INVALID_API_ENVELOPE',
      statusCode: 502,
      requestId: 'bad-schema-payload',
    });
  });

  it.each(['MONTHLY', 'DAILY'] as const)('accepts live backend SCREAMING_SNAKE_CASE salaryType %s in staffSchema (BUG-0121)', (salaryType) => {
    const parsed = staffSchema.safeParse({
      id: 'c2000000-0000-4000-8000-000000000001',
      employeeId: 'EMP-P1-001',
      name: 'Rohan Mehta',
      email: 'rohan.staff@phase1.test',
      phone: '9820000001',
      role: 'MANAGER',
      salary: 4500000,
      currency: 'INR',
      branch: 'Bandra Flagship',
      primaryBranchId: 'b1000000-0000-4000-8000-000000000001',
      assignedBranches: ['b1000000-0000-4000-8000-000000000001'],
      gender: 'OTHER',
      advanceSalary: 0,
      currentDue: 0,
      joinDate: '2026-01-14',
      joiningDate: '2026-01-14',
      isActive: true,
      status: 'ACTIVE',
      salaryType,
      certifications: [],
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.salary).toBe(4500000);
      expect(parsed.data.salaryType).toBe(salaryType === 'MONTHLY' ? 'Monthly' : 'Daily');
    }
  });
});
