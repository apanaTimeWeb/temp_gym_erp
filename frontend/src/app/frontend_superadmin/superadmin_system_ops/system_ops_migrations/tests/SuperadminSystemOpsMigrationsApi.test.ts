import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { ApiResponse } from '@/lib/api';

import { superadminSystemOpsMigrationsApiFetch as apiFetch } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_migrations/api/superadmin_system_ops_migrations_api_fetch.api';
import { migrationsApi } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_migrations/api/superadmin_system_ops_migrations.api';
import { SUPERADMIN_MIGRATION_STATUS_CODES } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_migrations/constants/superadmin_system_ops_migrations.constants';
import { SUPERADMIN_MIGRATIONS_HTTP_STATUS } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_migrations/utils/SuperadminSystemOpsMigrationsFeedback';

import type { MigrationLog } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_migrations/types/superadmin_system_ops_migrations.types';

vi.mock('@/app/frontend_superadmin/superadmin_system_ops/system_ops_migrations/api/superadmin_system_ops_migrations_api_fetch.api', () => ({
    superadminSystemOpsMigrationsApiFetch: vi.fn(),
}));

describe('migrationsApi contract', () => {
    beforeEach(() => vi.clearAllMocks());

    it('calls the feature endpoint with encoded server-side filter parameters and its Zod boundary', async () => {
        const payload: ApiResponse<MigrationLog[]> = {
            success: true,
            message: 'Migrations loaded',
            requestId: 'req-mig-list-1',
            data: [{
                id: 'MIG-001',
                version: 'v1.5.0',
                description: 'Initial schema',
                appliedAt: '2026-01-01T10:05:00Z',
                status: SUPERADMIN_MIGRATION_STATUS_CODES.COMPLETED,
                targetTenants: 'ALL',
                durationMs: 300000,
                errorLog: null,
            }],
        };
        vi.mocked(apiFetch).mockResolvedValue(payload);

        const result = await migrationsApi.fetchMigrations({ status: SUPERADMIN_MIGRATION_STATUS_CODES.FAILED, page: '1' });

        expect(apiFetch).toHaveBeenCalledWith(
            expect.stringContaining('?status=FAILED&page=1'),
            expect.objectContaining({ method: 'GET', dataSchema: expect.anything() }),
        );
        expect(result).toEqual(payload);
    });

    it('sends the target version and one explicit idempotency key on migration trigger', async () => {
        const payload: ApiResponse<{ id: string; version: string; status: string }> = {
            success: true,
            message: 'Migration triggered',
            requestId: 'req-mig-trig-1',
            data: { id: 'MIG-002', version: '2026.10', status: 'QUEUED' },
        };
        vi.mocked(apiFetch).mockResolvedValue(payload);

        await migrationsApi.startMigration('2026.10', 'migration-intent-001');

        expect(apiFetch).toHaveBeenCalledWith(
            expect.any(String),
            expect.objectContaining({
                method: 'POST',
                body: JSON.stringify({ targetVersion: '2026.10' }),
                headers: { 'Idempotency-Key': 'migration-intent-001' },
                dataSchema: expect.anything(),
            }),
        );
    });

    it('preserves the backend failure envelope instead of hiding the message', async () => {
        const payload: ApiResponse<{ id: string; version: string; status: string }> = {
            success: false,
            message: 'Tenant database is locked',
            data: null,
            errorCode: 'DATABASE_LOCKED',
            statusCode: SUPERADMIN_MIGRATIONS_HTTP_STATUS.LOCKED,
            requestId: 'req-mig-fail-1',
        };
        vi.mocked(apiFetch).mockResolvedValue(payload);

        const result = await migrationsApi.startMigration('2026.10', 'migration-intent-locked');

        expect(result.success).toBe(false);
        expect(result.message).toBe('Tenant database is locked');
    });
});
