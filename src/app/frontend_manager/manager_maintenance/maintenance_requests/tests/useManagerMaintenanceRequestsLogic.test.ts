import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { useManagerMaintenanceRequestsLogic } from '@/app/frontend_manager/manager_maintenance/maintenance_requests/hooks/useManagerMaintenanceRequestsLogic';

const UUID_V4_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const createAsync = vi.fn();
const resolveAsync = vi.fn().mockResolvedValue({ success: true });

vi.mock('@/app/frontend_manager/manager_maintenance/maintenance_requests/hooks/useManagerMaintenanceRequestsQueries', () => ({
  useManagerMaintenanceRequestsTickets: vi.fn(() => ({ data: [{ id: 'm1' }], isPending: true, isError: false, error: null, refetch: vi.fn() })),
}));
vi.mock('@/app/frontend_manager/manager_maintenance/maintenance_requests/hooks/useManagerMaintenanceRequestsMutations', () => ({
  useManagerMaintenanceRequestsMutations: vi.fn(() => ({
    createMaintenanceTicket: { mutateAsync: createAsync, isPending: true },
    resolveMaintenanceTicket: { mutateAsync: resolveAsync, isPending: false },
  })),
}));

describe('useManagerMaintenanceRequestsLogic', () => {
  it('generates UUIDv4 keys, reuses on identical retry, and rotates when payload changes or succeeds', async () => {
    createAsync.mockReset();
    resolveAsync.mockClear();

    createAsync
      .mockRejectedValueOnce(new Error('network blip'))
      .mockRejectedValueOnce(new Error('edited retry'))
      .mockResolvedValueOnce({ success: true });

    const { result } = renderHook(() => useManagerMaintenanceRequestsLogic());
    expect(result.current.isPending).toBe(true);

    await expect(result.current.createTicket({ title: 'x', equipment: 'y', priority: 'HIGH' })).resolves.toBe(false);
    await expect(result.current.createTicket({ title: 'x', equipment: 'y', priority: 'HIGH' })).resolves.toBe(false);
    await expect(result.current.createTicket({ title: 'x2', equipment: 'y', priority: 'HIGH' })).resolves.toBe(true);

    const firstKey = (createAsync.mock.calls[0]?.[0] as { idempotencyKey: string }).idempotencyKey;
    const retryKey = (createAsync.mock.calls[1]?.[0] as { idempotencyKey: string }).idempotencyKey;
    const editedKey = (createAsync.mock.calls[2]?.[0] as { idempotencyKey: string }).idempotencyKey;

    expect(firstKey).toMatch(UUID_V4_PATTERN);
    expect(retryKey).toBe(firstKey);
    expect(editedKey).toMatch(UUID_V4_PATTERN);
    expect(editedKey).not.toBe(firstKey);

    await expect(result.current.resolveTicket('m1')).resolves.toBe(true);
    const resolveKey = (resolveAsync.mock.calls[0]?.[0] as { idempotencyKey: string }).idempotencyKey;
    expect(resolveKey).toMatch(UUID_V4_PATTERN);
  });
});
