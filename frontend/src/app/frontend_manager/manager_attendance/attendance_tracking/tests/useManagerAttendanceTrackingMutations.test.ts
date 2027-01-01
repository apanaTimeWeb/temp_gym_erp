import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import { ManagerAttendanceTrackingApi } from '@/app/frontend_manager/manager_attendance/attendance_tracking/api/manager_attendance_tracking.api';
import { useManagerAttendanceTrackingMutations } from '@/app/frontend_manager/manager_attendance/attendance_tracking/hooks/useManagerAttendanceTrackingMutations';

const createWrapper = () => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return function QueryWrapper({ children }: { children: React.ReactNode }) {
    return React.createElement(QueryClientProvider, { client: queryClient }, children);
  };
};

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({ can: () => false, user: { id: 'mgr-1', tenantId: 'tenant-1', role: 'MANAGER' } }),
}));

const UUID_V4_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

describe('useManagerAttendanceTrackingMutations', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('sends a pure UUIDv4 Idempotency-Key and reuses it across retries for the same intent', async () => {
    const keys: string[] = [];
    vi.spyOn(ManagerAttendanceTrackingApi, 'markAttendance').mockImplementation(async (_body, key) => {
      keys.push(key);
      if (keys.length === 1) {
        return {
          success: false,
          message: 'Transient failure',
          data: null,
          errorCode: 'ERR_TEMP',
          statusCode: StatusCodes.SERVICE_UNAVAILABLE,
          requestId: crypto.randomUUID(),
        };
      }
      return {
        success: true,
        message: 'Attendance marked',
        data: { id: 'att-1', date: '2026-12-22', type: 'MEMBER', status: 'PRESENT' },
        requestId: crypto.randomUUID(),
      };
    });

    const showToast = vi.fn();
    const { result } = renderHook(
      () => useManagerAttendanceTrackingMutations(vi.fn(), vi.fn(), vi.fn(), showToast),
      { wrapper: createWrapper() },
    );

    const payload = {
      type: 'MEMBER' as const,
      memberId: 'M-1',
      date: '2026-12-22',
      status: 'PRESENT' as const,
      checkIn: '06:00',
    };

    await expect(act(() => result.current.markAttendance(payload))).rejects.toThrow('Transient failure');
    await act(() => result.current.markAttendance(payload));

    expect(keys).toHaveLength(2);
    expect(keys[0]).toMatch(UUID_V4_PATTERN);
    expect(keys[1]).toBe(keys[0]);
  });

  it('forwards sessionType, checkInMethod=Manual, and checkIn time for both MEMBER and STAFF', async () => {
    const captured: Array<Record<string, unknown>> = [];
    vi.spyOn(ManagerAttendanceTrackingApi, 'markAttendance').mockImplementation(async (body) => {
      captured.push(body as unknown as Record<string, unknown>);
      return {
        success: true,
        message: 'Attendance marked',
        data: { id: 'att-2', date: '2026-12-22', type: body.type, status: 'PRESENT' },
        requestId: crypto.randomUUID(),
      };
    });

    const { result } = renderHook(
      () => useManagerAttendanceTrackingMutations(vi.fn(), vi.fn(), vi.fn(), vi.fn()),
      { wrapper: createWrapper() },
    );

    await act(() => result.current.markAttendance({
      type: 'MEMBER', memberId: 'uuid-m-1', date: '2026-12-22', status: 'PRESENT', checkIn: '06:30', sessionType: 'PT',
    }));
    await act(() => result.current.markAttendance({
      type: 'STAFF', staffId: 'uuid-s-1', date: '2026-12-22', status: 'PRESENT', checkIn: '09:15',
    }));

    expect(captured[0]).toMatchObject({ type: 'MEMBER', memberId: 'uuid-m-1', sessionType: 'PT', checkIn: '06:30', checkInMethod: 'Manual' });
    expect(captured[1]).toMatchObject({ type: 'STAFF', staffId: 'uuid-s-1', checkIn: '09:15', checkInMethod: 'Manual' });
  });
});
