import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { infrastructureApi } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_infrastructure/api/superadmin_system_ops_infrastructure.api';
import { useSuperadminSystemOpsInfrastructureActions } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_infrastructure/hooks/useSuperadminSystemOpsInfrastructureActions';

import type { ApiResponse } from '@/lib/api';
import type { ReactNode } from 'react';

vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({ can: () => true, user: { id: 'sa-1', name: 'Super Admin', email: 'sa@example.com', role: 'superadmin', tenantId: 'tenant-1' } }),
}));
vi.mock('@/app/frontend_superadmin/superadmin_system_ops/system_ops_infrastructure/api/superadmin_system_ops_infrastructure.api', () => ({
  infrastructureApi: { flushGlobalCache: vi.fn(), flushTenantCache: vi.fn() },
}));

describe('useSuperadminSystemOpsInfrastructureActions', () => {
  it('flushes the global cache through the feature API and preserves idle state after success', async () => {
    const ok: ApiResponse<void> = { success: true, message: 'Flushed', data: undefined, requestId: 'test-request-id' };
    vi.mocked(infrastructureApi.flushGlobalCache).mockResolvedValue(ok);
    const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    const { result } = renderHook(() => useSuperadminSystemOpsInfrastructureActions(), { wrapper });
    await result.current.flushGlobalCache('key-1');
    expect(infrastructureApi.flushGlobalCache).toHaveBeenCalledWith('key-1');
    expect(result.current.isFlushingGlobal).toBe(false);
  });
});
