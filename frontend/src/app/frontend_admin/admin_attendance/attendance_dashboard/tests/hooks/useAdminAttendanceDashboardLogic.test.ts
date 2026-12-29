// RESPONSIBILITY: Defines regression tests for useAdminAttendanceDashboardLogic.
// DATA FLOW: test setup and controlled mocks → useAdminAttendanceLogic → assertions.

import { renderHook } from '@testing-library/react';
import { useQuery } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAdminAttendanceLogic } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/hooks/useAdminAttendanceDashboardLogic';
import { useAdminAttendanceDashboardUrlQuerySync } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/hooks/useAdminAttendanceDashboardUrlQuerySync';

const setCurrentPage = vi.fn();
const setStatusFilter = vi.fn();
const setDateRange = vi.fn();
const store = {
  search: 'riya',
  statusFilter: 'ALL',
  branchFilter: 'ALL',
  dateRange: 'TODAY',
  startDate: '',
  endDate: '',
  currentPage: 2,
  setCurrentPage,
  getState: () => ({
    setSearch: vi.fn(),
    setStatusFilter,
    setBranchFilter: vi.fn(),
    setDateRange,
    setStartDate: vi.fn(),
    setEndDate: vi.fn(),
  }),
};
const queries = [
  { data: { data: [{ id: 'd67245cf-68c9-42ec-a557-2fd38e7ebdcc' }], meta: { total: 21 } }, status: 'success', error: null, refetch: vi.fn() },
  { data: { data: { present: 20 } }, status: 'success', error: null, refetch: vi.fn() },
  { data: { data: [{ date: '2026-10-05', count: 20 }] }, status: 'success', error: null, refetch: vi.fn() },
];

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams('branchId=b2') }));
vi.mock('@tanstack/react-query', () => ({
  useQuery: vi.fn(),
  keepPreviousData: (prev: unknown) => prev,
}));
vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({ can: () => true, user: { id: 'u1', tenantId: 'tenant-1', role: 'ADMIN' } }),
}));
vi.mock('@/app/frontend_admin/admin_attendance/attendance_dashboard/state/useAdminAttendanceDashboardStore', () => ({
  useAdminAttendanceStore: Object.assign(() => store, { getState: () => store.getState() }),
}));
vi.mock('@/app/frontend_admin/admin_attendance/attendance_dashboard/hooks/useAdminAttendanceDashboardUrlQuerySync', () => ({
  useAdminAttendanceDashboardUrlQuerySync: vi.fn(),
}));
vi.mock('@/app/frontend_admin/admin_attendance/attendance_dashboard/hooks/useAdminAttendanceDashboardDebounce', () => ({
  useAdminAttendanceDebounce: (value: string) => value,
}));

describe('useAdminAttendanceLogic', () => {
  beforeEach(() => {
    store.dateRange = 'TODAY';
    store.startDate = '';
    store.endDate = '';
    setStatusFilter.mockReset();
    setDateRange.mockReset();
    vi.mocked(useQuery).mockReset();
    queries.forEach((q) => vi.mocked(useQuery).mockReturnValueOnce(q as never));
  });

  it('keeps summary and trend failures independent from a successful records query', () => {
    const retryRecords = vi.fn();
    const retrySummary = vi.fn();
    const retryTrend = vi.fn();
    vi.mocked(useQuery).mockReset();
    vi.mocked(useQuery)
      .mockReturnValueOnce({ data: { data: [], meta: { total: 0 } }, status: 'success', error: null, refetch: retryRecords } as never)
      .mockReturnValueOnce({ data: undefined, status: 'error', error: new Error('summary unavailable'), refetch: retrySummary } as never)
      .mockReturnValueOnce({ data: undefined, status: 'error', error: new Error('trend unavailable'), refetch: retryTrend } as never);

    const { result } = renderHook(() => useAdminAttendanceLogic());

    expect(result.current.status).toBe('success');
    expect(result.current.summaryStatus).toBe('error');
    expect(result.current.summaryError).toBe('attendance.AdminRepair.loadFailed');
    expect(result.current.trendStatus).toBe('error');
    expect(result.current.trendError).toBe('attendance.AdminRepair.loadFailed');
    expect(result.current.retrySummary).toBe(retrySummary);
    expect(result.current.retryTrend).toBe(retryTrend);
  });

  it('maps attendance API state to the view and calculates server-side pagination', () => {
    const { result } = renderHook(() => useAdminAttendanceLogic());
    expect(result.current.records).toEqual([{ id: 'd67245cf-68c9-42ec-a557-2fd38e7ebdcc' }]);
    expect(result.current.allFilteredCount).toBe(21);
    expect(result.current.totalPages).toBeGreaterThan(1);
    expect(result.current.summary).toEqual({ present: 20 });
    expect(result.current.trend).toEqual([{ date: '2026-10-05', count: 20 }]);
    expect(result.current.summaryStatus).toBe('success');
    expect(result.current.trendStatus).toBe('success');
    expect(result.current.retrySummary).toBe(queries[1].refetch);
    expect(result.current.retryTrend).toBe(queries[2].refetch);
  });

  it('gates CUSTOM queries until valid startDate <= endDate bounds are present', () => {
    store.dateRange = 'CUSTOM';
    store.startDate = '2026-10-10';
    store.endDate = '2026-10-01';
    renderHook(() => useAdminAttendanceLogic());
    expect(vi.mocked(useQuery).mock.calls[0]?.[0]).toMatchObject({ enabled: false });
    expect(vi.mocked(useQuery).mock.calls[1]?.[0]).toMatchObject({ enabled: false });
    expect(vi.mocked(useQuery).mock.calls[2]?.[0]).toMatchObject({ enabled: false });

    vi.mocked(useQuery).mockReset();
    queries.forEach((q) => vi.mocked(useQuery).mockReturnValueOnce(q as never));
    store.startDate = '2026-10-01';
    store.endDate = '2026-10-10';
    renderHook(() => useAdminAttendanceLogic());
    expect(vi.mocked(useQuery).mock.calls[0]?.[0]).toMatchObject({ enabled: true });
  });

  it('normalizes legacy lowercase URL enum params and malformed pagination before entering query state', () => {
    renderHook(() => useAdminAttendanceLogic());
    const [bindings] = vi.mocked(useAdminAttendanceDashboardUrlQuerySync).mock.calls.at(-1)!;
    const status = bindings.find((binding) => binding.key === 'status');
    const range = bindings.find((binding) => binding.key === 'range');
    status!.setValue('present');
    expect(setStatusFilter).toHaveBeenCalledWith('PRESENT');
    range!.setValue('this_week');
    expect(setDateRange).toHaveBeenCalledWith('THIS_WEEK');

    const page = bindings.find((binding) => binding.key === 'page');
    expect(page).toBeDefined();
    for (const invalid of ['1.5', '-1', 'Infinity', 'NaN', '', '0', '9007199254740992', '1e3', '0x10', '01', '2abc']) {
      page!.setValue(invalid);
      expect(setCurrentPage).toHaveBeenLastCalledWith(1);
    }
    page!.setValue('100001');
    expect(setCurrentPage).toHaveBeenLastCalledWith(100000);
    for (const valid of ['1', '12', '100000']) {
      page!.setValue(valid);
      expect(setCurrentPage).toHaveBeenLastCalledWith(Number(valid));
    }
  });

  it('prevents placeholderData from leaking previous records across tenant/branch/user scope switches', () => {
    renderHook(() => useAdminAttendanceLogic());
    const recordsOptions = vi.mocked(useQuery).mock.calls[0]?.[0] as {
      queryKey: readonly unknown[];
      placeholderData?: (prev: unknown, prevQuery?: { queryKey: readonly unknown[] }) => unknown;
    };
    const previousPayload = { data: [{ id: 'old-tenant-row' }] };
    expect(typeof recordsOptions.placeholderData).toBe('function');
    expect(
      recordsOptions.placeholderData?.(previousPayload, {
        queryKey: ['admin_attendance', 'attendance_dashboard', 'tenant-1', 'all-branches', 'u1', 'list', { page: 1 }],
      }),
    ).toBe(previousPayload);
    expect(
      recordsOptions.placeholderData?.(previousPayload, {
        queryKey: ['admin_attendance', 'attendance_dashboard', 'tenant-2', 'all-branches', 'u1', 'list', { page: 1 }],
      }),
    ).toBeUndefined();
    expect(
      recordsOptions.placeholderData?.(previousPayload, {
        queryKey: ['admin_attendance', 'attendance_dashboard', 'tenant-1', 'branch-other', 'u1', 'list', { page: 1 }],
      }),
    ).toBeUndefined();
    expect(
      recordsOptions.placeholderData?.(previousPayload, {
        queryKey: ['admin_attendance', 'attendance_dashboard', 'tenant-1', 'all-branches', 'u2', 'list', { page: 1 }],
      }),
    ).toBeUndefined();
  });
});
