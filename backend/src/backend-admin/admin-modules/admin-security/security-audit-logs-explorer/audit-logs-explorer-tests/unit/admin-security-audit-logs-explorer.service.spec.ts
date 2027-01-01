// RESPONSIBILITY: Unit tests for AdminSecurityAuditLogsExplorerQueryService (redaction, isolation, KPIs, actors, RAG).
// FLOW: Jest -> buildAuditLogsHarness() -> mocked repository & Redis cache.

import { UserRole } from '@/core/constants/auth.roles.constants';

import {
  AuditLogsInvalidRangeException,
  AuditLogsNotFoundException,
  AuditLogsQueryFailedException,
  AuditLogsUnauthenticatedException,
} from '@/backend-admin/admin-modules/admin-security/security-audit-logs-explorer/audit-logs-explorer-exceptions/admin-security-audit-logs-explorer.exceptions';
import { buildAuditLogsHarness } from '@/backend-admin/admin-modules/admin-security/security-audit-logs-explorer/audit-logs-explorer-tests/harness/security-audit-logs-explorer.harness';

import { RAG_RESPONSE_METADATA_KEY } from '@/core/decorators/rag-response.decorator';
import { AdminSecurityAuditLogsExplorerQueryController } from '@/backend-admin/admin-modules/admin-security/security-audit-logs-explorer/audit-logs-explorer-controllers/admin-security-audit-logs-explorer-query.controller';
import type { AuditLogsHarness } from '@/backend-admin/admin-modules/admin-security/security-audit-logs-explorer/audit-logs-explorer-tests/harness/security-audit-logs-explorer.harness';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

const ACTOR: AuthenticatedActor = {
  userId: '99999999-9999-4999-8999-999999999999',
  role: UserRole.ADMIN,
  deviceSessionId: '88888888-8888-4888-8888-888888888888',
  permVersion: 1,
};

describe('AdminSecurityAuditLogsExplorerQueryService', () => {
  let harness: AuditLogsHarness;

  beforeEach(async () => {
    harness = await buildAuditLogsHarness();
  });

  afterEach(async () => {
    await harness.moduleRef.close();
  });

  it('recursively redacts secrets/PII in audit log detail before & after snapshots', async () => {
    harness.readRepo.findById.mockResolvedValueOnce({
      id: '96000000-0000-4000-8000-000000000001',
      createdAt: '2026-12-24T10:00:00.000Z',
      branchId: null,
      actorId: 'actor-1',
      actorRole: 'ADMIN',
      action: 'PERMISSIONS.STAFF.OVERRIDE_UPDATED',
      entityType: 'staff',
      entityId: 'staff-1',
      oldValue: { passwordHash: 'hash1', enabled: true },
      newValue: { nested: { apiKey: 'sk_live_123', email: 'a@b.com', note: 'ok' } },
      correlationId: null,
      ipAddress: '10.0.0.1',
    });

    const detail = await harness.controller.fetchAuditLogById(ACTOR, '96000000-0000-4000-8000-000000000001');
    expect(detail.data.severity).toBe('HIGH');
    expect(detail.data.branchId).toBe('ALL');
    expect(detail.data.before).toEqual({ passwordHash: '[REDACTED]', enabled: true });
    expect(detail.data.after).toEqual({ nested: { apiKey: '[REDACTED]', email: '[REDACTED]', note: 'ok' } });
  });

  it('caches list + KPIs and renders markdown for ?format=rag', async () => {
    harness.readRepo.fetchPage.mockResolvedValueOnce({
      total: 1,
      rows: [
        {
          id: '96000000-0000-4000-8000-000000000001',
          createdAt: '2026-12-24T10:00:00.000Z',
          branchId: '11111111-1111-4111-8111-111111111111',
          actorId: 'actor-1',
          actorRole: 'ADMIN',
          action: 'PAYMENT.DELETED',
          entityType: 'payment',
          entityId: 'pay-1',
          oldValue: null,
          newValue: null,
          correlationId: null,
          ipAddress: null,
        },
      ],
    });
    const mapper = Reflect.getMetadata(
      RAG_RESPONSE_METADATA_KEY,
      AdminSecurityAuditLogsExplorerQueryController.prototype.fetchAuditLogs,
    ) as ((payload: unknown) => string) | undefined;
    expect(typeof mapper).toBe('function');
    const rag = await harness.controller.fetchAuditLogs(ACTOR, { format: 'rag' });
    expect(rag).toContain('# Audit Logs (1 of 1, page 1/1)');
    expect(rag).toContain('[HIGH]');
    expect(mapper?.(rag)).toBe(rag);

    harness.readRepo.fetchKpis.mockResolvedValueOnce({ totalLogs: 2, actionsToday: 1, uniqueActors: 2, criticalEvents: 1 });
    const kpis = await harness.controller.fetchAuditKpis(ACTOR);
    expect(kpis.data.criticalEvents).toBe(1);
    expect(harness.redisCache.set).toHaveBeenCalledTimes(2);

    // Raw actor/action filter text must be SHA-256 hashed in Redis cache key (BUG-0398).
    harness.readRepo.fetchPage.mockResolvedValueOnce({ total: 0, rows: [] });
    await harness.controller.fetchAuditLogs(ACTOR, { actor: 'secret@gym.test', action: 'SECRET.ACTION' });
    const lastKey = String(harness.redisCache.buildKey.mock.calls.at(-1)?.[2] ?? '');
    expect(lastKey).not.toContain('secret@gym.test');
    expect(lastKey).not.toContain('secret.action');
  });

  it('returns actors and guards missing detail, invalid range, DB errors, and unauthenticated actor', async () => {
    harness.readRepo.listActors.mockResolvedValueOnce(['actor-1', 'actor-2']);
    expect((await harness.controller.fetchActors(ACTOR)).data.actors).toEqual(['actor-1', 'actor-2']);

    harness.readRepo.findById.mockResolvedValueOnce(null);
    await expect(harness.service.fetchAuditLogById('96000000-0000-4000-8000-000000000099')).rejects.toBeInstanceOf(AuditLogsNotFoundException);

    await expect(harness.service.fetchAuditLogs({ from: '2026-12-31', to: '2026-12-01' })).rejects.toBeInstanceOf(AuditLogsInvalidRangeException);

    harness.readRepo.fetchKpis.mockRejectedValueOnce(new Error('db fail'));
    await expect(harness.service.fetchAuditKpis()).rejects.toBeInstanceOf(AuditLogsQueryFailedException);

    await expect(harness.controller.fetchAuditKpis(undefined)).rejects.toBeInstanceOf(AuditLogsUnauthenticatedException);
  });
});
