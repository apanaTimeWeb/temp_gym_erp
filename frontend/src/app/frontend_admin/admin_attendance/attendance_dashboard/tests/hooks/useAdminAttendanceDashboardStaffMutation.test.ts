// RESPONSIBILITY: Regression tests for single-intent UUIDv4 Idempotency-Key reuse, payload-change rotation, cancel reset, and cross-branch cache invalidation.
// DATA FLOW: controlled AdminAttendanceApi mock → useAdminAttendanceDashboardStaffMutation → header key & query invalidation assertions.

import React, { type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminAttendanceApi } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/api/admin_attendance_dashboard_api';
import { useAdminAttendanceDashboardStaffMutation } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/hooks/useAdminAttendanceDashboardStaffMutation';
import type { CreateStaffAttendanceDto } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/types/AdminAttendanceStaffManagerTypes';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/lib/toast', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('@/app/frontend_admin/admin_attendance/attendance_dashboard/api/admin_attendance_dashboard_api', () => ({
  AdminAttendanceApi: {
    createStaffAttendanceRecord: vi.fn(),
    updateStaffAttendanceRecord: vi.fn(),
  },
}));

const sampleDto: CreateStaffAttendanceDto = {
  staffId: 'e15f94aa-9e60-4630-89a0-e14512e5cedd',
  name: 'Rohit Mehta',
  role: 'MANAGER',
  branchName: 'Andheri East',
  shift: 'MORNING',
  checkInTime: '06:00 AM',
  checkOutTime: null,
  status: 'PRESENT',
  date: '2026-12-21',
};

function createWrapper(queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } })) {
  return {
    queryClient,
    Wrapper: function Wrapper({ children }: { children: ReactNode }) {
      return React.createElement(QueryClientProvider, { client: queryClient }, children);
    },
  };
}

describe('useAdminAttendanceDashboardStaffMutation idempotency lifecycle', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('reuses the exact same UUIDv4 key when retrying the same failed payload, and rotates when payload changes', async () => {
    const createMock = vi.mocked(AdminAttendanceApi.createStaffAttendanceRecord);
    createMock
      .mockRejectedValueOnce(new Error('network glitch'))
      .mockRejectedValueOnce(new Error('still failing'))
      .mockResolvedValueOnce({
        success: true,
        message: 'Saved',
        data: { ...sampleDto, id: '9e1decc9-8282-40df-be2f-84605f34761e', duration: 'In Progress' },
        requestId: crypto.randomUUID(),
      } as never);

    const { queryClient, Wrapper } = createWrapper();
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');
    const tenantId = '99999999-9999-4999-8999-999999999901';
    queryClient.setQueryData(['admin_attendance', 'attendance_dashboard', tenantId, 'all-branches', 'u1', 'staff-list', {}], { ok: true });
    queryClient.setQueryData(['admin_attendance', 'attendance_dashboard', tenantId, 'Andheri East', 'u1', 'staff-list', {}], { ok: true });
    queryClient.setQueryData(['admin_attendance', 'attendance_dashboard', 'other-tenant', 'all-branches', 'u1', 'staff-list', {}], { ok: true });

    const { result } = renderHook(
      () =>
        useAdminAttendanceDashboardStaffMutation({
          tenantScope: { tenantId, branchId: 'Andheri East', userId: 'u1' },
          onSuccessBanner: vi.fn(),
          onCloseAfterSuccess: vi.fn(),
          onServerError: vi.fn(),
        }),
      { wrapper: Wrapper },
    );

    await act(async () => {
      await expect(result.current.submitWithIdempotency(sampleDto)).rejects.toThrow();
    });
    const key1 = createMock.mock.calls[0]?.[1];
    expect(key1).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);

    await act(async () => {
      await expect(result.current.submitWithIdempotency(sampleDto)).rejects.toThrow();
    });
    expect(createMock.mock.calls[1]?.[1]).toBe(key1);

    await act(async () => {
      await result.current.submitWithIdempotency({ ...sampleDto, checkInTime: '06:15 AM' });
    });
    const key3 = createMock.mock.calls[2]?.[1];
    expect(key3).not.toBe(key1);

    const predicate = invalidateSpy.mock.calls[0]?.[0]?.predicate;
    expect(typeof predicate).toBe('function');
    expect(predicate?.({ queryKey: ['admin_attendance', 'attendance_dashboard', tenantId, 'all-branches', 'u1', 'staff-list', {}] } as never)).toBe(true);
    expect(predicate?.({ queryKey: ['admin_attendance', 'attendance_dashboard', tenantId, 'Andheri East', 'u1', 'staff-list', {}] } as never)).toBe(true);
    expect(predicate?.({ queryKey: ['admin_attendance', 'attendance_dashboard', 'other-tenant', 'all-branches', 'u1', 'staff-list', {}] } as never)).toBe(false);
  });

  it('generates a new key after explicit resetIdempotencyIntent()', async () => {
    const createMock = vi.mocked(AdminAttendanceApi.createStaffAttendanceRecord);
    createMock.mockRejectedValue(new Error('network glitch'));

    const { Wrapper } = createWrapper();
    const { result } = renderHook(
      () =>
        useAdminAttendanceDashboardStaffMutation({
          tenantScope: { tenantId: '99999999-9999-4999-8999-999999999901', userId: 'u1' },
          onSuccessBanner: vi.fn(),
          onCloseAfterSuccess: vi.fn(),
          onServerError: vi.fn(),
        }),
      { wrapper: Wrapper },
    );

    await act(async () => {
      await expect(result.current.submitWithIdempotency(sampleDto)).rejects.toThrow();
    });
    const firstKey = createMock.mock.calls[0]?.[1];

    act(() => {
      result.current.resetIdempotencyIntent();
    });

    await act(async () => {
      await expect(result.current.submitWithIdempotency(sampleDto)).rejects.toThrow();
    });
    expect(createMock.mock.calls[1]?.[1]).not.toBe(firstKey);
  });
});
