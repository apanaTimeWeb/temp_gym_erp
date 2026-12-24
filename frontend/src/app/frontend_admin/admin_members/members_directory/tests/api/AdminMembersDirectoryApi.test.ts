// RESPONSIBILITY: Defines regression tests for AdminMembersDirectoryApi.test; it verifies the owning module's behavior and does not implement production runtime behavior.
// DATA FLOW: test setup and controlled fixtures → owning module under test → assertions and cleanup (admin_members/members_directory/tests/api/AdminMembersDirectoryApi.test.ts)

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminMembersApi } from '@/app/frontend_admin/admin_members/members_directory/api/admin_members_directory_api';
import { apiFetch } from '@/lib/api';

vi.mock('@/lib/api', () => ({ apiFetch: vi.fn() }));

const validSummary = {
  totalMembers: 0,
  activeMembers: 0,
  expiredMembers: 0,
  pendingMembers: 0,
  expiringThisWeek: 0,
  expiringThisMonth: 0,
  totalOutstanding: 0,
  newThisMonth: 0,
};

const validMember = {
  id: 'm-1',
  name: 'Riya Sharma',
  email: 'riya@example.com',
  phone: '9876543210',
  branchId: '11111111-1111-4111-8111-111111111101',
  branchName: 'Downtown Main',
  planName: 'Annual Pro',
  status: 'active' as const,
  joinDate: '2026-01-01',
  expiryDate: '2027-01-01',
  pendingAmount: 0,
  gender: 'Female' as const,
};

describe('AdminMembersApi.fetchSummary', () => {
  beforeEach(() => vi.clearAllMocks());

  it('carries branch identity into the summary request', async () => {
    vi.mocked(apiFetch).mockResolvedValue({ success: true, requestId: 'admin-api-test-request', message: 'ok', data: validSummary });

    await AdminMembersApi.fetchSummary('11111111-1111-4111-8111-111111111102');

    expect(apiFetch).toHaveBeenCalledWith(
      expect.stringContaining('/summary?branchId=11111111-1111-4111-8111-111111111102'),
      expect.objectContaining({ method: 'GET' }),
    );
  });

  it('omits the branch query for the all-branches summary', async () => {
    vi.mocked(apiFetch).mockResolvedValue({ success: true, requestId: 'admin-api-test-request', message: 'ok', data: validSummary });

    await AdminMembersApi.fetchSummary();

    expect(apiFetch).toHaveBeenCalledWith(
      expect.stringMatching(/\/summary$/),
      expect.objectContaining({ method: 'GET' }),
    );
  });

  it('carries typed list filters into the list endpoint', async () => {
    vi.mocked(apiFetch).mockResolvedValue({ success: true, requestId: 'admin-api-test-request', message: 'ok', data: [], meta: { total: 0, page: 1, limit: 10, totalPages: 1, hasNextPage: false, hasPrevPage: false } });
    await AdminMembersApi.fetchMembers({ search: 'Riya', status: 'active', branchId: '11111111-1111-4111-8111-111111111102', gender: 'Female', plan: 'pro', page: 2, limit: 10 });
    expect(apiFetch).toHaveBeenCalledWith(expect.stringContaining('/api/v1/admin/members/list?'), expect.objectContaining({ method: 'GET' }));
    expect(apiFetch).toHaveBeenCalledWith(expect.stringContaining('search=Riya'), expect.objectContaining({ method: 'GET' }));
    expect(String(vi.mocked(apiFetch).mock.calls[0]?.[0])).toContain('branchId=11111111-1111-4111-8111-111111111102');
    expect(String(vi.mocked(apiFetch).mock.calls[0]?.[0])).toContain('gender=Female');
  });

  it('uses the member ID through the module route-config function for details and validates schema', async () => {
    vi.mocked(apiFetch).mockResolvedValue({ success: true, requestId: 'admin-api-test-request', message: 'ok', data: validMember });
    const result = await AdminMembersApi.fetchMemberById('m-1');
    expect(result.data.id).toBe('m-1');
    expect(apiFetch).toHaveBeenCalledWith(expect.stringContaining('m-1'), expect.objectContaining({ method: 'GET' }));
  });

  it('rejects malformed payloads that violate runtime Zod schemas', async () => {
    vi.mocked(apiFetch).mockResolvedValue({ success: true, requestId: 'admin-api-test-request', message: 'ok', data: { id: 'm-1' } });
    await expect(AdminMembersApi.fetchMemberById('m-1')).rejects.toThrow('The server response data does not satisfy the expected schema.');
  });

  it('encodes filtered CSV export parameters and validates the string response', async () => {
    vi.mocked(apiFetch).mockResolvedValue({ success: true, requestId: 'admin-api-test-request', message: 'ok', data: 'ID,Name' });
    await AdminMembersApi.exportMembers({ search: 'Riya Sharma', status: 'active', branchId: '11111111-1111-4111-8111-111111111102' });
    expect(apiFetch).toHaveBeenCalledWith(expect.stringContaining('search=Riya+Sharma'), expect.objectContaining({ method: 'GET' }));
  });
});
