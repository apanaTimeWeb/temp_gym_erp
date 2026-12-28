import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { ApiResponse } from '@/lib/api';

import { migrationsApi } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_migrations/api/superadmin_system_ops_migrations.api';
import { MigrationDomainActionError, useSuperadminSystemOpsMigrationsDeploymentMutation } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_migrations/hooks/useSuperadminSystemOpsMigrationsDeploymentMutation';
import { SUPERADMIN_MIGRATIONS_HTTP_STATUS } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_migrations/utils/SuperadminSystemOpsMigrationsFeedback';

import type { ReactNode } from 'react';

vi.mock('@/lib/usePermissions', () => ({ usePermissions: () => ({ can: () => false, user: { id: 'sa-1', role: 'SUPERADMIN', tenantId: 'global' } }) }));
vi.mock("@/app/frontend_superadmin/superadmin_system_ops/system_ops_migrations/api/superadmin_system_ops_migrations.api", () => ({ migrationsApi: { startMigration: vi.fn() } }));
vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/lib/toast', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

type StartMigrationResult = ApiResponse<{ id: string; version: string; status: string }>;

describe('useSuperadminSystemOpsMigrationsDeploymentMutation', () => {
  it('starts the requested migration with the caller-provided idempotency key', async () => {
    const ok: StartMigrationResult = {
      success: true,
      message: 'Started',
      data: { id: 'migration-1', version: '2026.10.1', status: 'IN_PROGRESS' },
      requestId: 'req-mig-dep-1',
    };
    vi.mocked(migrationsApi.startMigration).mockResolvedValue(ok);
    const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    const { result } = renderHook(() => useSuperadminSystemOpsMigrationsDeploymentMutation(), { wrapper });
    await result.current.mutateAsync({ targetVersion: '2026.10.1', idempotencyKey: 'key-1' });
    expect(migrationsApi.startMigration).toHaveBeenCalledWith('2026.10.1', 'key-1');
  });

  it('preserves domain error messages and distinguishes transport failures', async () => {
    const { toast } = await import('@/lib/toast');
    const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    const { result } = renderHook(() => useSuperadminSystemOpsMigrationsDeploymentMutation(), { wrapper });
    const locked: StartMigrationResult = {
      success: false,
      message: 'Tenant database is locked',
      data: null,
      errorCode: 'DATABASE_LOCKED',
      statusCode: SUPERADMIN_MIGRATIONS_HTTP_STATUS.LOCKED,
      requestId: 'req-mig-dep-2',
    };
    vi.mocked(migrationsApi.startMigration).mockResolvedValueOnce(locked);
    await expect(result.current.mutateAsync({ targetVersion: 'v1.6.0', idempotencyKey: 'domain-key' })).rejects.toBeInstanceOf(MigrationDomainActionError);
    expect(toast.error).toHaveBeenCalledWith('Tenant database is locked', { id: 'superadmin-migrations-deploy-error' });
    vi.mocked(migrationsApi.startMigration).mockRejectedValueOnce(new Error('internal transport details'));
    await expect(result.current.mutateAsync({ targetVersion: 'v1.6.0', idempotencyKey: 'transport-key' })).rejects.toThrow('internal transport details');
    expect(toast.error).toHaveBeenCalledWith('ui.action_failed_retry', { id: 'superadmin-migrations-deploy-error' });
  });
});
