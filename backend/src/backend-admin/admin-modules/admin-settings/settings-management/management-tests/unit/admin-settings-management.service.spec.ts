// RESPONSIBILITY: Behavioral unit tests covering secrets, tenant scope, caching, rollback, idempotency, roles, and RAG.
// FLOW: Jest -> isolated TestingModule with stubbed repositories/TX/cache/encryption -> asserts security invariants.

import 'reflect-metadata';

import { HttpStatus } from '@nestjs/common';

import {
  AdminSettingsEmptyPayloadException,
  AdminSettingsInvalidAppStoreUrlException,
  AdminSettingsInvalidWebhookUrlException,
  AdminSettingsQueryFailedException,
  AdminSettingsTwoFactorReadOnlyException,
} from '@/backend-admin/admin-modules/admin-settings/settings-management/management-exceptions/admin-settings-management.exceptions';
import {
  mapRolesReferenceToRag,
  mapSettingsToRag,
} from '@/backend-admin/admin-modules/admin-settings/settings-management/management-mappers/admin-settings-management-rag.mapper';
import { AdminSettingsManagementReadRepository } from '@/backend-admin/admin-modules/admin-settings/settings-management/management-repositories/admin-settings-management-read.repository';
import { AdminSettingsManagementRolesReferenceRepository } from '@/backend-admin/admin-modules/admin-settings/settings-management/management-repositories/admin-settings-management-roles-reference.repository';
import { AdminSettingsManagementWriteRepository } from '@/backend-admin/admin-modules/admin-settings/settings-management/management-repositories/admin-settings-management-write.repository';
import { AdminSettingsManagementOrchestratorService } from '@/backend-admin/admin-modules/admin-settings/settings-management/management-services/admin-settings-management-orchestrator.service';
import { AdminSettingsManagementQueryService } from '@/backend-admin/admin-modules/admin-settings/settings-management/management-services/admin-settings-management-query.service';
import {
  createSettingsManagementTestModule,
  SETTINGS_HARNESS_IDS,
} from '@/backend-admin/admin-modules/admin-settings/settings-management/management-tests/harness/settings-management.harness';

describe('SettingsManagement services security & persistence behavior', () => {
  it('masks encrypted secrets on fetchSettings, caches masked wire payload, and never swallows DB errors', async () => {
    const { moduleRef, stubs } = await createSettingsManagementTestModule();
    const queryService = moduleRef.get(AdminSettingsManagementQueryService);
    const readRepo = moduleRef.get(AdminSettingsManagementReadRepository);

    jest.spyOn(readRepo, 'findAllActiveByGym').mockResolvedValue([
      {
        id: '1', gym_id: SETTINGS_HARNESS_IDS.GYM_A, branch_id: null, setting_key: 'integration',
        setting_value_json: { memberAppEnabled: true, apiKeyEncrypted: 'enc:v1:sk_live_secret9876' },
        business_timezone: 'Asia/Kolkata', created_at: new Date(), updated_at: new Date(),
      },
      {
        id: '2', gym_id: SETTINGS_HARNESS_IDS.GYM_A, branch_id: null, setting_key: 'payment',
        setting_value_json: { razorpayEnabled: true, razorpayWebhookSecretEncrypted: 'enc:v1:whsec_12345678' },
        business_timezone: 'Asia/Kolkata', created_at: new Date(), updated_at: new Date(),
      },
    ]);

    const result = await queryService.fetchSettings();
    expect(result.integration.apiKey).toBe('••••••••9876');
    expect(result.payment.razorpayWebhookSecret).toBe('••••••••5678');
    expect(stubs.redisCache.set).toHaveBeenCalledWith(
      `cache:admin:settings-management:${SETTINGS_HARNESS_IDS.GYM_A}:settings`,
      expect.objectContaining({ integration: expect.objectContaining({ apiKey: '••••••••9876' }) }),
      300,
    );
    expect(mapSettingsToRag(result)).toContain('configured (masked)');
    expect(mapSettingsToRag(result)).not.toContain('sk_live_secret9876');

    stubs.redisCache.get.mockResolvedValueOnce({ status: 'HIT', value: result });
    const cached = await queryService.fetchSettings();
    expect(cached).toEqual(result);
    expect(readRepo.findAllActiveByGym).toHaveBeenCalledTimes(1);

    jest.spyOn(readRepo, 'findAllActiveByGym').mockRejectedValueOnce(new Error('DB connection lost'));
    await expect(queryService.fetchSettings()).rejects.toThrow(AdminSettingsQueryFailedException);
    await moduleRef.close();
  });

  it('encrypts secrets, preserves mask placeholder, keeps twoFactorAuth immutable, syncs timezone, and invalidates after commit', async () => {
    const { moduleRef, stubs } = await createSettingsManagementTestModule();
    const orchestrator = moduleRef.get(AdminSettingsManagementOrchestratorService);
    const readRepo = moduleRef.get(AdminSettingsManagementReadRepository);
    const writeRepo = moduleRef.get(AdminSettingsManagementWriteRepository);

    const afterCommitHooks: Array<() => Promise<void> | void> = [];
    stubs.tenantDbManager.getCurrentTenantDataSource.mockResolvedValue({});
    stubs.idempotency.executeOnce.mockImplementation(async (_input, action: () => Promise<unknown>) => ({
      replayed: false, ...(await action() as { statusCode: number; body: Record<string, unknown> }),
    }));
    stubs.unitOfWork.execute.mockImplementation(async (_ds, work: (s: unknown) => Promise<unknown>) => {
      const res = await work({
        manager: {},
        onAfterCommit: (hook: () => Promise<void> | void) => afterCommitHooks.push(hook),
      });
      return res;
    });

    jest.spyOn(writeRepo, 'lockActiveSections').mockResolvedValue([
      {
        id: '1', gym_id: SETTINGS_HARNESS_IDS.GYM_A, branch_id: null, setting_key: 'integration',
        setting_value_json: { apiKeyEncrypted: 'enc:v1:old_secret_9999' },
        business_timezone: 'Asia/Kolkata', created_at: new Date(), updated_at: new Date(),
      },
      {
        id: '2', gym_id: SETTINGS_HARNESS_IDS.GYM_A, branch_id: null, setting_key: 'general',
        setting_value_json: { timezone: 'Asia/Kolkata', twoFactorAuth: true },
        business_timezone: 'Asia/Kolkata', created_at: new Date(), updated_at: new Date(),
      },
    ]);
    const upsertSpy = jest.spyOn(writeRepo, 'upsertSection').mockResolvedValue();
    const tzSyncSpy = jest.spyOn(writeRepo, 'syncBusinessTimezone').mockResolvedValue();
    const auditSpy = jest.spyOn(writeRepo, 'recordEventAndAudit').mockResolvedValue();
    jest.spyOn(readRepo, 'findAllActiveByGym').mockResolvedValue([
      {
        id: '1', gym_id: SETTINGS_HARNESS_IDS.GYM_A, branch_id: null, setting_key: 'integration',
        setting_value_json: { apiKeyEncrypted: 'enc:v1:old_secret_9999' },
        business_timezone: 'Asia/Dubai', created_at: new Date(), updated_at: new Date(),
      },
      {
        id: '2', gym_id: SETTINGS_HARNESS_IDS.GYM_A, branch_id: null, setting_key: 'general',
        setting_value_json: { timezone: 'Asia/Dubai', twoFactorAuth: true },
        business_timezone: 'Asia/Dubai', created_at: new Date(), updated_at: new Date(),
      },
    ]);

    const res = await orchestrator.updateSettings(
      {
        integration: { apiKey: '••••••••9999', qrCheckInEnabled: true },
        payment: { razorpayWebhookSecret: 'whsec_brand_new_secret' },
        general: { timezone: 'Asia/Dubai' },
      },
      SETTINGS_HARNESS_IDS.IDEMPOTENCY_KEY_1,
    );

    expect(res.statusCode).toBe(HttpStatus.OK);
    // Secret masked placeholder must preserve existing ciphertext untouched.
    expect(upsertSpy).toHaveBeenCalledWith({}, SETTINGS_HARNESS_IDS.GYM_A, 'integration', {
      apiKeyEncrypted: 'enc:v1:old_secret_9999', qrCheckInEnabled: true,
    }, 'Asia/Dubai');
    // New webhook secret must be encrypted at rest (never plaintext).
    expect(upsertSpy).toHaveBeenCalledWith({}, SETTINGS_HARNESS_IDS.GYM_A, 'payment', {
      razorpayWebhookSecretEncrypted: 'enc:v1:whsec_brand_new_secret',
    }, 'Asia/Dubai');
    // General update must preserve existing twoFactorAuth=true.
    expect(upsertSpy).toHaveBeenCalledWith({}, SETTINGS_HARNESS_IDS.GYM_A, 'general', {
      timezone: 'Asia/Dubai', twoFactorAuth: true,
    }, 'Asia/Dubai');
    expect(tzSyncSpy).toHaveBeenCalledWith({}, SETTINGS_HARNESS_IDS.GYM_A, 'Asia/Dubai');

    // Audit & Idempotency records must never leak plaintext secrets.
    const auditArg = auditSpy.mock.calls[0]?.[1];
    expect(JSON.stringify(auditArg?.newSnapshot)).not.toContain('whsec_brand_new_secret');
    expect(JSON.stringify(auditArg?.newSnapshot)).not.toContain('enc:v1:');
    const idemArg = stubs.idempotency.executeOnce.mock.calls[0]?.[0] as { payload: Record<string, unknown> };
    expect(JSON.stringify(idemArg.payload)).not.toContain('whsec_brand_new_secret');

    // Cache invalidation deferred strictly to afterCommit hook.
    expect(stubs.redisCache.delMany).not.toHaveBeenCalled();
    expect(afterCommitHooks).toHaveLength(1);
    await afterCommitHooks[0]?.();
    expect(stubs.redisCache.delMany).toHaveBeenCalledTimes(1);
    await moduleRef.close();
  });

  it('rejects empty payload, defense-in-depth twoFactorAuth write, and unsafe URLs before TX', async () => {
    const { moduleRef, stubs } = await createSettingsManagementTestModule();
    const orchestrator = moduleRef.get(AdminSettingsManagementOrchestratorService);

    await expect(orchestrator.updateSettings({}, SETTINGS_HARNESS_IDS.IDEMPOTENCY_KEY_1)).rejects.toThrow(
      AdminSettingsEmptyPayloadException,
    );
    await expect(
      orchestrator.updateSettings(
        { general: { twoFactorAuth: true } as unknown as Record<string, unknown> },
        SETTINGS_HARNESS_IDS.IDEMPOTENCY_KEY_1,
      ),
    ).rejects.toThrow(AdminSettingsTwoFactorReadOnlyException);
    await expect(
      orchestrator.updateSettings(
        { integration: { appStoreLink: 'http://insecure.example.com' } },
        SETTINGS_HARNESS_IDS.IDEMPOTENCY_KEY_1,
      ),
    ).rejects.toThrow(AdminSettingsInvalidAppStoreUrlException);
    await expect(
      orchestrator.updateSettings(
        { integration: { webhookUrl: 'https://169.254.169.254/latest/meta-data' } },
        SETTINGS_HARNESS_IDS.IDEMPOTENCY_KEY_1,
      ),
    ).rejects.toThrow(AdminSettingsInvalidWebhookUrlException);
    expect(stubs.idempotency.executeOnce).not.toHaveBeenCalled();
    await moduleRef.close();
  });

  it('maps MASTER_DB role defaults + TENANT_DB overrides using canonical uppercase roles', async () => {
    const { moduleRef } = await createSettingsManagementTestModule();
    const queryService = moduleRef.get(AdminSettingsManagementQueryService);
    const readRepo = moduleRef.get(AdminSettingsManagementReadRepository);
    const rolesRefRepo = moduleRef.get(AdminSettingsManagementRolesReferenceRepository);

    jest.spyOn(rolesRefRepo, 'findTenantRoleDefaults').mockResolvedValue([
      { role_code: 'MANAGER', permission_key: 'gyms.read', is_granted: true },
      { role_code: 'TRAINER', permission_key: 'gyms.read', is_granted: false },
    ]);
    jest.spyOn(rolesRefRepo, 'findGymNameById').mockResolvedValue('Smart Gym');
    jest.spyOn(readRepo, 'findActiveRoleOverridesByGym').mockResolvedValue([
      { role_code: 'trainer', permission_key: 'gyms.read', is_allowed: true },
    ]);

    const ref = await queryService.fetchRolesPermissions();
    expect(ref.roleDefaults).toEqual([
      { role: 'MANAGER', permissions: { 'gyms.read': true } },
      { role: 'TRAINER', permissions: { 'gyms.read': false } },
    ]);
    expect(ref.gymOverrides).toEqual([
      { gymId: SETTINGS_HARNESS_IDS.GYM_A, gymName: 'Smart Gym', role: 'TRAINER', overrides: { 'gyms.read': true } },
    ]);
    expect(mapRolesReferenceToRag(ref)).toContain('MANAGER');
    await moduleRef.close();
  });
});
