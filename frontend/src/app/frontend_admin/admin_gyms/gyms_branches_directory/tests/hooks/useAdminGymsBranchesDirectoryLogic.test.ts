// RESPONSIBILITY: Defines regression tests for useAdminGymsBranchesDirectoryLogic.test; it verifies the owning module's behavior and does not implement production runtime behavior.
// DATA FLOW: test setup and controlled fixtures → owning module under test → assertions and cleanup (admin_branches/branches_directory/tests/hooks/useAdminGymsBranchesDirectoryLogic.test.ts)

import { BRANCH_STATUS } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/constants/AdminGymsBranchesDirectoryConstants';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useQuery } from '@tanstack/react-query';
import { useAdminBranchesLogic } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/hooks/useAdminGymsBranchesDirectoryLogic';
import type { Branch } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/types/AdminGymsBranchesDirectoryTypes';

const store = {
  timeRange: 'this_month', startDate: '2026-10-01', endDate: '2026-10-05', search: 'alpha', statusFilter: 'all', selectedBranchId: null, detailView: null,
  setSearch: vi.fn(), setStatusFilter: vi.fn(), setTimeRange: vi.fn(), setStartDate: vi.fn(), setEndDate: vi.fn(), setSelectedBranchId: vi.fn(), setDetailView: vi.fn(),
};
const sampleBranches: Branch[] = [
  { id: '11111111-1111-4111-8111-111111111101', name: 'Alpha Gym', location: 'Noida', branchCode: 'A1', status: BRANCH_STATUS.ACTIVE, revenue: 1000, expenses: 400, studentsCount: 50, staffCount: 5 },
  { id: '11111111-1111-4111-8111-111111111102', name: 'Beta Gym', location: 'Delhi', branchCode: 'B1', status: BRANCH_STATUS.INACTIVE, revenue: 500, expenses: 300, studentsCount: 20, staffCount: 3 },
];
const listQuery = { data: { data: sampleBranches }, isPending: false, isError: false, refetch: vi.fn(), status: 'success' };
const detailQuery = { data: undefined, isPending: false, isError: false, refetch: vi.fn(), status: 'idle', error: null };

vi.mock('@tanstack/react-query', () => ({ useQuery: vi.fn() }));
vi.mock('@/app/frontend_admin/admin_gyms/gyms_branches_directory/state/useAdminGymsBranchesDirectoryStore', () => ({ useAdminBranchesStore: () => store }));
vi.mock('@/app/frontend_admin/admin_gyms/gyms_branches_directory/hooks/useAdminGymsBranchesDirectoryQueries', () => ({ useAdminBranchesQueries: () => listQuery }));

describe('useAdminBranchesLogic', () => {
  beforeEach(() => {
    Object.values(store).forEach((value) => { if (typeof value === 'function') (value as ReturnType<typeof vi.fn>).mockReset(); });
    vi.mocked(useQuery).mockReturnValue(detailQuery as never);
  });

  it('filters branch rows from the module store and opens/closes the selected detail', () => {
    const { result } = renderHook(() => useAdminBranchesLogic());
    expect(result.current.branches.map((branch) => branch.id)).toEqual(['11111111-1111-4111-8111-111111111101']);
    act(() => result.current.openDetail(sampleBranches[0], 'revenue'));
    expect(store.setSelectedBranchId).toHaveBeenCalledWith('11111111-1111-4111-8111-111111111101');
    expect(store.setDetailView).toHaveBeenCalledWith('revenue');
    act(() => result.current.closeDetail());
    expect(store.setSelectedBranchId).toHaveBeenCalledWith(null);
    expect(store.setDetailView).toHaveBeenCalledWith(null);
  });
});
