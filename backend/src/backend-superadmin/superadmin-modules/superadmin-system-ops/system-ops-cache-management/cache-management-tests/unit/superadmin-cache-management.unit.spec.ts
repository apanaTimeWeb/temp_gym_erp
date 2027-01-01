// RESPONSIBILITY: Behavioral unit tests covering INFO parsing, offline 503 honesty, SCAN+UNLINK scoping, 404 tenant checks, and RAG escaping (Rules 101, 106, 113, 117).
// FLOW: Jest -> domain helpers + createCacheManagementTestHarness().

import { CacheConnectionStatus } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-cache-management/cache-management-constants/superadmin-cache-management.enums';
import {
  buildConnectedTelemetry,
  buildDisconnectedTelemetry,
  buildTenantCachePattern,
  normalizeTenantIds,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-cache-management/cache-management-domain/superadmin-cache-management.domain';
import {
  SuperadminCacheRedisUnavailableException,
  SuperadminCacheTenantNotFoundException,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-cache-management/cache-management-exceptions/superadmin-cache-management.exceptions';
import { mapCacheTenantsToRag } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-cache-management/cache-management-mappers/superadmin-cache-management-rag.mapper';
import { SuperadminCacheManagementOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-cache-management/cache-management-services/superadmin-cache-management-orchestrator.service';
import { SuperadminCacheManagementQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-cache-management/cache-management-services/superadmin-cache-management-query.service';
import { createCacheManagementTestHarness } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-cache-management/cache-management-tests/harness/cache-management.harness';
import { CACHE_SEED_IDS } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-cache-management/cache-management-tests/harness/cache-management.seed';

describe('SuperadminCacheManagement unit behavior', () => {
  it('parses real Redis INFO stats safely and returns honest DISCONNECTED zeros', () => {
    const rawInfo = [
      '# Memory',
      'used_memory:52428800',
      'maxmemory:104857600',
      '# Stats',
      'keyspace_hits:900',
      'keyspace_misses:100',
      '# Server',
      'uptime_in_seconds:7200',
    ].join('\r\n');

    expect(buildConnectedTelemetry(rawInfo, 420)).toEqual({
      status: CacheConnectionStatus.CONNECTED,
      memoryUsagePercent: 50,
      hitRatioPercent: 90,
      totalKeysCached: 420,
      uptimeHours: 2,
    });
    expect(buildConnectedTelemetry('used_memory:100\nmaxmemory:0', 5).memoryUsagePercent).toBe(0);
    expect(buildDisconnectedTelemetry()).toEqual({
      status: CacheConnectionStatus.DISCONNECTED,
      memoryUsagePercent: 0,
      hitRatioPercent: 0,
      totalKeysCached: 0,
      uptimeHours: 0,
    });
    expect(buildTenantCachePattern(CACHE_SEED_IDS.GYM_ONE_ID)).toBe(
      `cache:*:${CACHE_SEED_IDS.GYM_ONE_ID}:*`,
    );
    expect(
      normalizeTenantIds([
        CACHE_SEED_IDS.GYM_TWO_ID,
        CACHE_SEED_IDS.GYM_ONE_ID,
        CACHE_SEED_IDS.GYM_ONE_ID,
      ]),
    ).toEqual([CACHE_SEED_IDS.GYM_ONE_ID, CACHE_SEED_IDS.GYM_TWO_ID]);
    expect(mapCacheTenantsToRag([{ id: 'id-1', name: 'Iron | Core\nGym' }])).toContain(
      'Iron \\| Core Gym',
    );
  });

  it('reports DISCONNECTED telemetry and throws honest 503 on flush when Redis is offline', async () => {
    const recordEventAndAudit = jest.fn();
    const moduleRef = await createCacheManagementTestHarness({
      readRepo: {
        findExistingActiveTenantIds: jest.fn().mockResolvedValue([CACHE_SEED_IDS.GYM_ONE_ID]),
      },
      writeRepo: { recordEventAndAudit },
      redisClient: { getClient: async () => null },
    });
    const querySvc = moduleRef.get(SuperadminCacheManagementQueryService);
    const orch = moduleRef.get(SuperadminCacheManagementOrchestratorService);

    expect((await querySvc.getRedisTelemetry()).status).toBe(CacheConnectionStatus.DISCONNECTED);
    await expect(orch.flushGlobalCache('550e8400-e29b-41d4-a716-446655442801')).rejects.toThrow(
      SuperadminCacheRedisUnavailableException,
    );
    await expect(
      orch.flushTenantCache(
        { tenantIds: [CACHE_SEED_IDS.GYM_ONE_ID] },
        '550e8400-e29b-41d4-a716-446655442802',
      ),
    ).rejects.toThrow(SuperadminCacheRedisUnavailableException);
    expect(recordEventAndAudit).not.toHaveBeenCalled();
  });

  it('scans and unlinks strictly cache:* prefixes and rejects missing tenants with 404', async () => {
    const scan = jest
      .fn()
      .mockResolvedValueOnce(['1', ['cache:dash:g1:a', 'cache:dash:g1:b']])
      .mockResolvedValueOnce(['0', []]);
    const unlink = jest.fn().mockResolvedValue(2);
    const flushall = jest.fn();
    const flushdb = jest.fn();
    const recordEventAndAudit = jest.fn().mockResolvedValue(undefined);
    const fakeRedis = {
      scan,
      unlink,
      flushall,
      flushdb,
      info: jest
        .fn()
        .mockResolvedValue(
          'used_memory:10\nmaxmemory:100\nkeyspace_hits:1\nkeyspace_misses:1\nuptime_in_seconds:3600',
        ),
      dbsize: jest.fn().mockResolvedValue(2),
    };

    const moduleRef = await createCacheManagementTestHarness({
      readRepo: {
        findExistingActiveTenantIds: jest
          .fn()
          .mockResolvedValueOnce([])
          .mockResolvedValueOnce([CACHE_SEED_IDS.GYM_ONE_ID]),
      },
      writeRepo: { recordEventAndAudit },
      redisClient: { getClient: async () => fakeRedis as never },
    });
    const orch = moduleRef.get(SuperadminCacheManagementOrchestratorService);

    await expect(
      orch.flushTenantCache(
        { tenantIds: [CACHE_SEED_IDS.GYM_ONE_ID] },
        '550e8400-e29b-41d4-a716-446655442803',
      ),
    ).rejects.toThrow(SuperadminCacheTenantNotFoundException);

    const res = await orch.flushTenantCache(
      { tenantIds: [CACHE_SEED_IDS.GYM_ONE_ID] },
      '550e8400-e29b-41d4-a716-446655442804',
    );
    expect(res.statusCode).toBe(200);
    expect(scan).toHaveBeenCalledWith(
      '0',
      'MATCH',
      `cache:*:${CACHE_SEED_IDS.GYM_ONE_ID}:*`,
      'COUNT',
      500,
    );
    expect(unlink).toHaveBeenCalledWith('cache:dash:g1:a', 'cache:dash:g1:b');
    expect(flushall).not.toHaveBeenCalled();
    expect(flushdb).not.toHaveBeenCalled();
    expect(recordEventAndAudit).toHaveBeenCalledTimes(1);
  });
});
