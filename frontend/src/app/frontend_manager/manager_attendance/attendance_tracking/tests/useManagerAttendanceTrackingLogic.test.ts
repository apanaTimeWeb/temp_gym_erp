import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';

import { ManagerAttendanceTrackingApi } from '@/app/frontend_manager/manager_attendance/attendance_tracking/api/manager_attendance_tracking.api';
import * as moduleUnderTest from '@/app/frontend_manager/manager_attendance/attendance_tracking/hooks/useManagerAttendanceTrackingLogic';
import { useSearchParams } from 'next/navigation';

const createWrapper = () => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return function QueryWrapper({ children }: { children: React.ReactNode }) {
    return React.createElement(QueryClientProvider, { client: queryClient }, children);
  };
};

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({ can: () => false, user: { id: 'mgr-1', tenantId: 'tenant-1', role: 'MANAGER' } }),
}));
vi.mock('next/navigation', () => ({
  useRouter: vi.fn(() => ({ replace: vi.fn(), push: vi.fn(), back: vi.fn(), refresh: vi.fn() })),
  usePathname: vi.fn(() => '/manager'),
  useSearchParams: vi.fn(() => new URLSearchParams()),
}));

describe('useManagerAttendanceTrackingLogic co-located hook contract', () => {
  it('exports the expected callable hook', () => {
    expect(typeof moduleUnderTest.useManagerAttendanceTrackingLogic).toBe('function');
  });

  it('can initialize its public hook contract without executing a real backend request', () => {
    const hook = moduleUnderTest.useManagerAttendanceTrackingLogic as (...args: never[]) => unknown;
    const { result } = renderHook(() => hook(), { wrapper: createWrapper() });
    expect(result.current).toBeDefined();
  });

  it('omits range, startDate and endDate when an explicit date filter is active', () => {
    vi.mocked(useSearchParams).mockReturnValueOnce(
      new URLSearchParams('date=2026-11-15&range=this_month&startDate=2026-12-01&endDate=2026-12-31') as ReturnType<typeof useSearchParams>,
    );
    const listSpy = vi.spyOn(ManagerAttendanceTrackingApi, 'fetchAttendanceRecords').mockResolvedValueOnce({
      success: true,
      message: 'ok',
      requestId: crypto.randomUUID(),
      data: { attendances: [], total: 0 },
    });
    renderHook(() => moduleUnderTest.useManagerAttendanceTrackingLogic(), { wrapper: createWrapper() });
    expect(listSpy).toHaveBeenCalledWith(expect.objectContaining({ date: '2026-11-15' }));
    const calledParams = listSpy.mock.calls[0]?.[0] ?? {};
    expect(calledParams.range).toBeUndefined();
    expect(calledParams.startDate).toBeUndefined();
    expect(calledParams.endDate).toBeUndefined();
  });
});
