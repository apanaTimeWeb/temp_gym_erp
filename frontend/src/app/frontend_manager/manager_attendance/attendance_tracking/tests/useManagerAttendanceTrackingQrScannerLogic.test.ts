import { act, renderHook } from '@testing-library/react';
import { format } from 'date-fns';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import { ManagerAttendanceTrackingApi } from '@/app/frontend_manager/manager_attendance/attendance_tracking/api/manager_attendance_tracking.api';
import { useManagerAttendanceTrackingQrScannerLogic } from '@/app/frontend_manager/manager_attendance/attendance_tracking/hooks/useManagerAttendanceTrackingQrScannerLogic';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({ can: () => false, user: { id: 'mgr-1', tenantId: 'tenant-1', role: 'MANAGER' } }),
}));

vi.mock('@tanstack/react-query', () => ({
  useQuery: vi.fn(() => ({ data: undefined, isPending: false, isLoading: false, isFetching: false, isError: false, error: null, refetch: vi.fn() })),
  useMutation: vi.fn(() => ({ mutate: vi.fn(), mutateAsync: vi.fn().mockResolvedValue({ success: true, message: 'Test mutation succeeded', data: null }), isPending: false, isSuccess: false, isError: false, error: null })),
  useQueryClient: vi.fn(() => ({ invalidateQueries: vi.fn(), setQueryData: vi.fn(), getQueryData: vi.fn() })),
  useIsMutating: vi.fn(() => 0),
}));

describe('useManagerAttendanceTrackingQrScannerLogic co-located hook contract', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('exports the expected callable hook', () => {
    expect(typeof useManagerAttendanceTrackingQrScannerLogic).toBe('function');
  });

  it('can initialize its public hook contract without executing a real backend request', () => {
    const { result } = renderHook(() => useManagerAttendanceTrackingQrScannerLogic());
    expect(result.current).toBeDefined();
    expect(typeof result.current.resolveMember).toBe('function');
    expect(result.current.demoMode).toBe(false);
  });

  it('sends checkInMethod=QR, status=PRESENT, and local civil date on QR check-in', async () => {
    const uuid = '33333333-3333-4333-8333-333333333333';
    vi.spyOn(ManagerAttendanceTrackingApi, 'fetchAttendanceMembers').mockResolvedValueOnce({
      success: true,
      message: 'ok',
      requestId: crypto.randomUUID(),
      data: { members: [{ id: uuid, name: 'Amit Sharma', phone: '••••••3210', status: 'ACTIVE' }] },
    });
    const markSpy = vi.spyOn(ManagerAttendanceTrackingApi, 'markAttendance').mockResolvedValueOnce({
      success: true,
      message: 'Marked',
      requestId: crypto.randomUUID(),
      data: { id: 'att-qr-1', memberId: uuid, date: format(new Date(), 'yyyy-MM-dd'), type: 'MEMBER', status: 'PRESENT', checkInMethod: 'QR' },
    });

    const { result } = renderHook(() => useManagerAttendanceTrackingQrScannerLogic());
    await act(() => result.current.resolveMember(uuid));
    await act(() => result.current.handleCheckIn());

    expect(markSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        memberId: uuid,
        type: 'MEMBER',
        status: 'PRESENT',
        checkInMethod: 'QR',
        date: format(new Date(), 'yyyy-MM-dd'),
      }),
      expect.stringMatching(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i),
    );
  });

  it('refuses ambiguous duplicate-name matches and blocks check-in for BANNED members (BUG-0432/0433)', async () => {
    vi.spyOn(ManagerAttendanceTrackingApi, 'fetchAttendanceMembers').mockResolvedValueOnce({
      success: true,
      message: 'ok',
      requestId: crypto.randomUUID(),
      data: {
        members: [
          { id: '11111111-1111-4111-8111-111111111111', name: 'Rahul Sharma', phone: '••••••1111', status: 'ACTIVE' },
          { id: '22222222-2222-4222-8222-222222222222', name: 'Rahul Sharma', phone: '••••••2222', status: 'ACTIVE' },
        ],
      },
    });
    const { result } = renderHook(() => useManagerAttendanceTrackingQrScannerLogic());
    await act(() => result.current.resolveMember('Rahul Sharma'));
    expect(result.current.currentMember).toBeNull();
    expect(result.current.status).toBe('IDLE');

    const bannedId = '44444444-4444-4444-8444-444444444444';
    vi.spyOn(ManagerAttendanceTrackingApi, 'fetchAttendanceMembers').mockResolvedValueOnce({
      success: true,
      message: 'ok',
      requestId: crypto.randomUUID(),
      data: { members: [{ id: bannedId, name: 'Banned User', phone: '••••••4444', status: 'BANNED' }] },
    });
    const markSpy = vi.spyOn(ManagerAttendanceTrackingApi, 'markAttendance');
    await act(() => result.current.resolveMember(bannedId));
    expect(result.current.currentMember?.status).toBe('BANNED');
    await act(() => result.current.handleCheckIn());
    expect(markSpy).not.toHaveBeenCalled();
  });
});
