import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const useQuery = vi.fn();
const usePermissions = vi.fn((): { can: (permission: string) => boolean; user: { id: string } | null } => ({
  can: () => false,
  user: { id: 'trainer-1' },
}));
const fetchAllTrainerAttendanceRecords = vi.fn();
const fetchTrainerAttendanceRecords = vi.fn();
const fetchTrainerAttendanceStats = vi.fn();
const fetchTrainerAttendanceMembersBasic = vi.fn();
const useDebounce = vi.fn((value: string) => value);

vi.mock('@tanstack/react-query', () => ({ useQuery }));
vi.mock('@/lib/usePermissions', () => ({ usePermissions }));
vi.mock('@/app/frontend_trainer/trainer_operations/operations_member_attendance/api/TrainerOperationsMemberAttendanceAttendanceApi', () => ({
  fetchAllTrainerAttendanceRecords,
  fetchTrainerAttendanceRecords,
  fetchTrainerAttendanceStats,
  fetchTrainerAttendanceMembersBasic,
}));
vi.mock('@/app/frontend_trainer/trainer_operations/operations_member_attendance/hooks/TrainerOperationsMemberAttendanceuseTrainerInfrastructureDebounce', () => ({
  useTrainerInfrastructureDebounce: useDebounce,
}));

interface CapturedQueryOptions {
  queryKey: unknown[];
  queryFn: () => Promise<unknown>;
  enabled?: boolean;
}

describe('useTrainerAttendanceQuery', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useQuery.mockImplementation((options: CapturedQueryOptions) => options);
  });

  it('propagates attendance tab, search, date, pagination, sorting, and trainer identity into the query contract', async () => {
    const { useTrainerAttendanceRecordsQuery } = await import('@/app/frontend_trainer/trainer_operations/operations_member_attendance/hooks/useTrainerOperationsMemberAttendanceAttendanceQuery');
    const { result: hookResult } = renderHook(() => useTrainerAttendanceRecordsQuery({
      tab: 'MY_ATTENDANCE',
      search: 'Rahul',
      filterDate: '2026-09-30',
      currentPage: 2,
      sortBy: 'date',
      sortDirection: 'asc',
    }));
    const result = hookResult.current as unknown as CapturedQueryOptions;
    expect(result.queryFn).toBeTypeOf('function');
    expect(result.queryKey[0]).toBe('trainer_attendance');
    expect(result.queryKey[1]).toEqual({ tenantId: 'no-tenant', branchId: 'all', userId: 'trainer-1' });
    expect(result.queryKey[2]).toBe('records');
    const key = JSON.stringify(result.queryKey);
    expect(key).toContain('Rahul');
    expect(key).toContain('2026-09-30');
    expect(fetchTrainerAttendanceRecords).not.toHaveBeenCalled();
  });

  it('selects the correct stats and member query contracts', async () => {
    const { useTrainerAttendanceStatsQuery, useTrainerAttendanceMembersQuery } = await import('@/app/frontend_trainer/trainer_operations/operations_member_attendance/hooks/useTrainerOperationsMemberAttendanceAttendanceQuery');
    const statsResult = renderHook(() => useTrainerAttendanceStatsQuery()).result.current as unknown as CapturedQueryOptions;
    const membersResult = renderHook(() => useTrainerAttendanceMembersQuery()).result.current as unknown as CapturedQueryOptions;
    expect(statsResult.queryKey).toEqual(['trainer_attendance', { tenantId: 'no-tenant', branchId: 'all', userId: 'trainer-1' }, 'stats']);
    expect(membersResult.queryKey).toEqual(['trainer_attendance', { tenantId: 'no-tenant', branchId: 'all', userId: 'trainer-1' }, 'members']);
  });

  it('keys complete My Attendance history by trainer identity', async () => {
    const { useTrainerAttendanceMyHistoryQuery } = await import('@/app/frontend_trainer/trainer_operations/operations_member_attendance/hooks/useTrainerOperationsMemberAttendanceAttendanceQuery');
    const result = renderHook(() => useTrainerAttendanceMyHistoryQuery(true)).result.current as unknown as CapturedQueryOptions;

    expect(result.queryKey).toEqual(['trainer_attendance', { tenantId: 'no-tenant', branchId: 'all', userId: 'trainer-1' }, 'my-history', 'trainer-1']);
    expect(result.enabled).toBe(true);
    expect(result.queryFn).toBeTypeOf('function');
    expect(fetchAllTrainerAttendanceRecords).not.toHaveBeenCalled();
  });

  it('refuses an unscoped My Attendance request when trainer identity is unavailable', async () => {
    usePermissions.mockReturnValue({ can: () => false, user: null });
    const { useTrainerAttendanceRecordsQuery } = await import('@/app/frontend_trainer/trainer_operations/operations_member_attendance/hooks/useTrainerOperationsMemberAttendanceAttendanceQuery');
    const result = renderHook(() => useTrainerAttendanceRecordsQuery({
      tab: 'MY_ATTENDANCE',
      search: '',
      filterDate: 'ALL_TIME',
      currentPage: 1,
      sortBy: 'date',
      sortDirection: 'asc',
    })).result.current as unknown as CapturedQueryOptions;

    await expect(result.queryFn()).rejects.toThrow(/authenticated trainer identity/i);
    expect(fetchTrainerAttendanceRecords).not.toHaveBeenCalled();
  });
});
