// RESPONSIBILITY: Regression tests for single-intent UUIDv4 Idempotency-Key reuse, payload-change rotation, and cancel reset.
// DATA FLOW: controlled AdminAttendanceApi mock → useAdminAttendanceDashboardStaffMutation → header key assertions.

import React, { type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminAttendanceApi } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/api/admin_attendance_dashboard_api';
import { useAdminAttendanceDashboardStaffMutation } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/hooks/useAdminAttendanceDashboardStaffMutation';
import type { CreateStaffAttendanceDto } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/types/AdminAttendanceStaffManagerTypes';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('@/app/frontend_admin/admin_attendance/attendance_dashboard/api/admin_attendance_dashboard_api', () => ({
  AdminAttendanceApi: {
    createStaffAttendanceRecord: vi.fn(),
    updateStaffAttendanceRecord: vi.fn(),
  },
}));

const sampleDto: CreateStaffAttendanceDto = {
  staffId: 'e15f94aa-9e60-4630-89a0-e14512e5cedd',
  name: 'Rohit Mehta',
  role: 'Manager',
  branchName: 'Andheri East',
  shift: 'Morning (06:00 - 15:00)',
  checkInTime: '06:00 AM',
  checkOutTime: null,
  status: 'present',
  date: '2026-12-21',
};

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  });
  return function Wrapper({ children }: { children: ReactNode }) {
    return React.createElement(QueryClientProvider, { client: queryClient }, children);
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
        data: { ...sampleDto, id: 'sa-1', duration: 'In Progress' },
        requestId: crypto.randomUUID(),
      } as never);

    const { result } = renderHook(
      () =>
        useAdminAttendanceDashboardStaffMutation({
          tenantScope: { tenantId: '99999999-9999-4999-8999-999999999901', userId: 'u1' },
          onSuccessBanner: vi.fn(),
          onCloseAfterSuccess: vi.fn(),
          onServerError: vi.fn(),
        }),
      { wrapper: createWrapper() },
    );

    // Attempt 1 (fails)
    await act(async () => {
      await expect(result.current.submitWithIdempotency(sampleDto)).rejects.toThrow();
    });
    const key1 = createMock.mock.calls[0]?.[1];
    expect(key1).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);

    // Attempt 2: exact retry → SAME key
    await act(async () => {
      await expect(result.current.submitWithIdempotency(sampleDto)).rejects.toThrow();
    });
    expect(createMock.mock.calls[1]?.[1]).toBe(key1);

    // Attempt 3: changed payload → NEW key
    await act(async () => {
      await result.current.submitWithIdempotency({ ...sampleDto, checkInTime: '06:15 AM' });
    });
    const key3 = createMock.mock.calls[2]?.[1];
    expect(key3).not.toBe(key1);
  });

  it('generates a new key after explicit resetIdempotencyIntent()', async () => {
    const createMock = vi.mocked(AdminAttendanceApi.createStaffAttendanceRecord);
    createMock.mockRejectedValue(new Error('network glitch'));

    const { result } = renderHook(
      () =>
        useAdminAttendanceDashboardStaffMutation({
          tenantScope: { tenantId: '99999999-9999-4999-8999-999999999901', userId: 'u1' },
          onSuccessBanner: vi.fn(),
          onCloseAfterSuccess: vi.fn(),
          onServerError: vi.fn(),
        }),
      { wrapper: createWrapper() },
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
