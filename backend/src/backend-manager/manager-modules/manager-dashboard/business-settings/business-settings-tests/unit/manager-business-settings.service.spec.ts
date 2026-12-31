// RESPONSIBILITY: Unit tests verifying honest defaults, URL XSS guard, IANA timezone sync, PII masking in RAG, redacted audit, and cache invalidation.
// FLOW: Jest -> business-settings harness -> zero live PG/Redis required.

import { HttpStatus } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';

import {
  ALL_BUSINESS_SETTINGS_SECTION_KEYS,
  BUSINESS_SETTINGS_SECTION_KEYS,
} from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-constants/manager-business-settings.constants';
import { isSafeOptionalHttpUrl } from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-domain/manager-business-settings.domain';
import {
  BusinessSettingsEmptyUpdateException,
  BusinessSettingsInvalidTimezoneException,
  BusinessSettingsInvalidUrlException,
  BusinessSettingsQueryFailedException,
} from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-exceptions/manager-business-settings.exceptions';
import { mapBusinessSettingsToRag } from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-mappers/manager-business-settings-rag.mapper';
import { mapRowsToBusinessSettings } from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-mappers/manager-business-settings.mapper';
import { ManagerBusinessSettingsReadRepository } from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-repositories/manager-business-settings-read.repository';
import { ManagerBusinessSettingsWriteRepository } from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-repositories/manager-business-settings-write.repository';
import {
  BUSINESS_SETTINGS_SEED_IDS,
  SAMPLE_BUSINESS_SETTINGS,
} from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-tests/fixtures/manager-business-settings-mock-scenarios';
import {
  createBusinessSettingsTestHarness,
  type BusinessSettingsHarnessDeps,
} from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-tests/harness/business-settings.harness';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

const ACTOR: AuthenticatedActor = {
  userId: BUSINESS_SETTINGS_SEED_IDS.ACTOR_ID,
  role: UserRole.MANAGER,
  deviceSessionId: BUSINESS_SETTINGS_SEED_IDS.DEVICE_SESSION_ID,
  permVersion: 1,
};

function buildDeps(): BusinessSettingsHarnessDeps {
  return {
    tenantContext: {
      getGymId: jest.fn(() => BUSINESS_SETTINGS_SEED_IDS.GYM_ID),
      getBranchId: jest.fn(() => BUSINESS_SETTINGS_SEED_IDS.BRANCH_ID),
      getRequestId: jest.fn(() => BUSINESS_SETTINGS_SEED_IDS.REQUEST_ID),
    },
    tenantDbManager: {
      getCurrentTenantDataSource: jest.fn(async () => ({ manager: {} } as never)),
    },
    unitOfWork: {
      execute: jest.fn(async (_ds: unknown, work: (s: { manager: unknown; onAfterCommit: (hook: () => Promise<void> | void) => void }) => Promise<unknown>) => {
        const localHooks: Array<() => Promise<void> | void> = [];
        const result = await work({
          manager: {},
          onAfterCommit: (hook) => {
            localHooks.push(hook);
          },
        });
        for (const hook of localHooks) await hook();
        return result;
      }),
    },
    idempotency: {
      executeOnce: jest.fn(async (_input: unknown, action: () => Promise<{ statusCode: number; body: Record<string, unknown> }>) => ({
        replayed: false,
        ...(await action()),
      })),
    },
    redisCache: {
      buildKey: jest.fn((ns: string, scope: string, id: string) => `${ns}:${scope}:${id}`),
      get: jest.fn(async () => ({ status: 'MISS' as const, value: null })),
      set: jest.fn(async () => undefined),
    },
    readRepo: {
      findAllSections: jest.fn(async () => []),
      findGymTimezone: jest.fn(async () => null),
    },
    writeRepo: {
      lockSections: jest.fn(async () => []),
      upsertSection: jest.fn(async () => undefined),
      syncBusinessTimezone: jest.fn(async () => undefined),
      recordEventAndAudit: jest.fn(async () => undefined),
    },
  } as unknown as BusinessSettingsHarnessDeps;
}

describe('ManagerBusinessSettings — Unit & Orchestrator Tests', () => {
  it('returns honest empty/zero defaults when no settings rows exist yet', () => {
    const mapped = mapRowsToBusinessSettings([]);
    expect(mapped.gymProfile.gymName).toBe('');
    expect(mapped.operatingHours).toHaveLength(7);
    expect(mapped.operatingHours.every((d) => !d.isOpen)).toBe(true);
    expect(mapped.membershipSettings.gracePeriodDays).toBe(0);
    expect(mapped.notificationTemplates).toEqual([]);
  });

  it('rejects javascript:/data: URLs and masks contact PII in RAG markdown', () => {
    expect(isSafeOptionalHttpUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeOptionalHttpUrl('data:text/html,<x>')).toBe(false);
    expect(isSafeOptionalHttpUrl('https://example.com')).toBe(true);
    expect(isSafeOptionalHttpUrl('')).toBe(true);

    const rag = mapBusinessSettingsToRag(SAMPLE_BUSINESS_SETTINGS);
    expect(rag).not.toContain('9876543210');
    expect(rag).not.toContain('contact@example.com');
    expect(rag).toContain('***10');
    expect(rag).toContain('c***@example.com');
  });

  it('propagates DB errors as safe 500 instead of silently returning defaults', async () => {
    const deps = buildDeps();
    deps.readRepo.findAllSections.mockRejectedValueOnce(new Error('PG down'));
    const { queryService } = createBusinessSettingsTestHarness(deps);
    await expect(queryService.getSettings()).rejects.toBeInstanceOf(
      BusinessSettingsQueryFailedException,
    );
  });

  it('rejects empty update, invalid IANA timezone, and unsafe website URL before TX', async () => {
    const deps = buildDeps();
    const { orchestrator } = createBusinessSettingsTestHarness(deps);

    await expect(
      orchestrator.updateSettings(ACTOR, {}, BUSINESS_SETTINGS_SEED_IDS.IDEMPOTENCY_KEY),
    ).rejects.toBeInstanceOf(BusinessSettingsEmptyUpdateException);
    await expect(
      orchestrator.updateSettings(
        ACTOR,
        { preferences: { language: 'en-US', timezone: 'Mars/Phobos', pushNotificationsEnabled: true, emailDailyReports: false } },
        BUSINESS_SETTINGS_SEED_IDS.IDEMPOTENCY_KEY,
      ),
    ).rejects.toBeInstanceOf(BusinessSettingsInvalidTimezoneException);
    await expect(
      orchestrator.updateSettings(
        ACTOR,
        { gymProfile: { ...SAMPLE_BUSINESS_SETTINGS.gymProfile, website: 'javascript:alert(1)' } },
        BUSINESS_SETTINGS_SEED_IDS.IDEMPOTENCY_KEY,
      ),
    ).rejects.toBeInstanceOf(BusinessSettingsInvalidUrlException);
    expect(deps.unitOfWork.execute).not.toHaveBeenCalled();
  });

  it('upserts preferences, syncs business_timezone, emits redacted audit, and bumps cache after commit', async () => {
    const deps = buildDeps();
    deps.readRepo.findAllSections.mockResolvedValueOnce([
      {
        setting_key: BUSINESS_SETTINGS_SECTION_KEYS.PREFERENCES,
        setting_value_json: { language: 'hi-IN', timezone: 'UTC', pushNotificationsEnabled: true, emailDailyReports: false },
        business_timezone: 'UTC',
        updated_at: new Date('2026-12-26T08:00:00.000Z'),
      },
    ]);
    const { orchestrator } = createBusinessSettingsTestHarness(deps);

    const res = await orchestrator.updateSettings(
      ACTOR,
      { preferences: { language: 'hi-IN', timezone: 'UTC', pushNotificationsEnabled: true, emailDailyReports: false } },
      BUSINESS_SETTINGS_SEED_IDS.IDEMPOTENCY_KEY,
    );
    expect(res.statusCode).toBe(HttpStatus.OK);
    expect(res.body.data.preferences.timezone).toBe('UTC');
    expect(deps.writeRepo.syncBusinessTimezone).toHaveBeenCalledWith(expect.anything(), BUSINESS_SETTINGS_SEED_IDS.GYM_ID, 'UTC');
    expect(deps.writeRepo.recordEventAndAudit).toHaveBeenCalledTimes(1);
    expect(deps.redisCache.set).toHaveBeenCalledTimes(1);
  });

  it('preserves existing gym business_timezone when updating a different section without preferences', async () => {
    const deps = buildDeps();
    deps.writeRepo.lockSections.mockResolvedValueOnce([]);
    deps.readRepo.findGymTimezone.mockResolvedValueOnce('America/New_York');
    deps.readRepo.findAllSections.mockResolvedValueOnce([
      {
        setting_key: BUSINESS_SETTINGS_SECTION_KEYS.PREFERENCES,
        setting_value_json: { language: 'en-US', timezone: 'America/New_York', pushNotificationsEnabled: true, emailDailyReports: false },
        business_timezone: 'America/New_York',
        updated_at: new Date('2026-12-26T08:00:00.000Z'),
      },
      {
        setting_key: BUSINESS_SETTINGS_SECTION_KEYS.GYM_PROFILE,
        setting_value_json: SAMPLE_BUSINESS_SETTINGS.gymProfile as unknown as Record<string, unknown>,
        business_timezone: 'America/New_York',
        updated_at: new Date('2026-12-27T08:00:00.000Z'),
      },
    ]);
    const { orchestrator } = createBusinessSettingsTestHarness(deps);

    const res = await orchestrator.updateSettings(
      ACTOR,
      { gymProfile: SAMPLE_BUSINESS_SETTINGS.gymProfile },
      BUSINESS_SETTINGS_SEED_IDS.IDEMPOTENCY_KEY,
    );
    expect(res.statusCode).toBe(HttpStatus.OK);
    expect(deps.writeRepo.upsertSection).toHaveBeenCalledWith(
      expect.anything(),
      BUSINESS_SETTINGS_SEED_IDS.GYM_ID,
      BUSINESS_SETTINGS_SECTION_KEYS.GYM_PROFILE,
      expect.anything(),
      'America/New_York',
    );
    expect(deps.writeRepo.syncBusinessTimezone).not.toHaveBeenCalled();
    expect(res.body.data.preferences.timezone).toBe('America/New_York');
  });

  it('prefers manager_preferences timezone over newer unrelated section rows in mapper', () => {
    const mapped = mapRowsToBusinessSettings([
      {
        setting_key: BUSINESS_SETTINGS_SECTION_KEYS.OPERATING_HOURS,
        setting_value_json: { items: SAMPLE_BUSINESS_SETTINGS.operatingHours },
        business_timezone: 'Asia/Kolkata',
        updated_at: new Date('2026-12-28T08:00:00.000Z'),
      },
      {
        setting_key: BUSINESS_SETTINGS_SECTION_KEYS.PREFERENCES,
        setting_value_json: { language: 'en-US', timezone: 'Europe/London', pushNotificationsEnabled: true, emailDailyReports: false },
        business_timezone: 'Europe/London',
        updated_at: new Date('2026-12-26T08:00:00.000Z'),
      },
    ]);
    expect(mapped.preferences.timezone).toBe('Europe/London');
  });

  it('applies statement_timeout and always releases QueryRunner in read repository', async () => {
    const query = jest.fn(async (sql: string, _params?: unknown[]) => {
      if (sql.includes('SELECT ts."business_timezone"')) return [{ business_timezone: 'UTC' }];
      return [];
    });
    const connect = jest.fn(async () => undefined);
    const release = jest.fn(async () => undefined);
    const dsManager = {
      getCurrentTenantDataSource: jest.fn(async () => ({
        createQueryRunner: () => ({ connect, query, release }),
      })),
    } as unknown as TenantDataSourceManagerService;

    const repo = new ManagerBusinessSettingsReadRepository(dsManager);
    const tz = await repo.findGymTimezone(BUSINESS_SETTINGS_SEED_IDS.GYM_ID);
    expect(tz).toBe('UTC');
    expect(connect).toHaveBeenCalledTimes(1);
    expect(query.mock.calls[0]?.[0]).toContain('SET statement_timeout');
    expect(query.mock.calls[query.mock.calls.length - 1]?.[0]).toBe('RESET statement_timeout');
    expect(release).toHaveBeenCalledTimes(1);
  });

  it('scopes manager syncBusinessTimezone strictly to manager_* keys (CMP-017)', async () => {
    const query = jest.fn(async () => []);
    const writeRepo = new ManagerBusinessSettingsWriteRepository();
    await writeRepo.syncBusinessTimezone({ query } as never, BUSINESS_SETTINGS_SEED_IDS.GYM_ID, 'UTC');
    expect(query).toHaveBeenCalledTimes(1);
    const [sql, params] = query.mock.calls[0] as unknown as [string, unknown[]];
    expect(sql).toContain(`"setting_key" = ANY($3::text[])`);
    expect(params).toEqual([BUSINESS_SETTINGS_SEED_IDS.GYM_ID, 'UTC', [...ALL_BUSINESS_SETTINGS_SECTION_KEYS]]);
  });
});
