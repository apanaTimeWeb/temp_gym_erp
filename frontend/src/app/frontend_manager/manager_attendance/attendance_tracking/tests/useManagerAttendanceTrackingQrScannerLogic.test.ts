import { renderHook } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';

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
  it('exports the expected callable hook', () => {
    expect(typeof useManagerAttendanceTrackingQrScannerLogic).toBe('function');
  });

  it('can initialize its public hook contract without executing a real backend request', () => {
    const { result } = renderHook(() => useManagerAttendanceTrackingQrScannerLogic());
    expect(result.current).toBeDefined();
    expect(typeof result.current.resolveMember).toBe('function');
    expect(result.current.demoMode).toBe(false);
  });
});
