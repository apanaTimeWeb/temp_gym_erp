// RESPONSIBILITY: Unit tests covering domain key derivation, flag CRUD, canary validation, 23505 race, delete null contract, and RAG escaping (Rule 101).
// FLOW: Isolated harness -> Services/Domain/Mappers -> verifies features-management invariants.

import { HttpStatus } from '@nestjs/common';

import { SUPERADMIN_FEATURES_EVENTS } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-constants/superadmin-features-management.constants';
import {
  deriveFeatureFlagKey,
  normalizeTenantIds,
} from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-domain/superadmin-features-management.domain';
import {
  SuperadminFeatureDuplicateKeyException,
  SuperadminFeatureInvalidKeyException,
  SuperadminFeatureInvalidPayloadException,
  SuperadminFeatureInvalidTenantsException,
  SuperadminFeatureNotFoundException,
} from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-exceptions/superadmin-features-management.exceptions';
import { mapFeaturesOverviewToRag } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-mappers/superadmin-features-management-rag.mapper';
import { SuperadminFeaturesManagementOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-services/superadmin-features-management-orchestrator.service';
import { SuperadminFeaturesManagementQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-services/superadmin-features-management-query.service';
import { createFeaturesManagementTestHarness } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-tests/harness/features-management.harness';
import {
  buildFeatureFlagSeed,
  FEATURES_SEED_IDS,
} from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-tests/harness/features-management.seed';

describe('SuperadminFeaturesManagement unit', () => {
  it('derives allowlisted snake_case keys and rejects invalid empty/numeric-leading names', () => {
    expect(deriveFeatureFlagKey('AI Workout Coach!')).toBe('ai_workout_coach');
    expect(() => deriveFeatureFlagKey('123')).toThrow(SuperadminFeatureInvalidKeyException);
    expect(() => deriveFeatureFlagKey('!!!')).toThrow(SuperadminFeatureInvalidKeyException);
    expect(normalizeTenantIds([' B ', 'a', 'b'])).toEqual(['a', 'b']);
  });

  it('creates a global flag with canary overrides, writes outbox/audit, and handles duplicate + PG 23505', async () => {
    const seed = buildFeatureFlagSeed();
    const createGlobalFlag = jest.fn().mockResolvedValue(seed.id);
    const syncTenantOverrides = jest.fn().mockResolvedValue(undefined);
    const recordEventAndAudit = jest.fn().mockResolvedValue(undefined);

    const moduleRef = await createFeaturesManagementTestHarness({
      readRepo: {
        existsGlobalFlagKey: jest.fn().mockResolvedValue(false),
        findActiveTenantIds: jest.fn().mockResolvedValue([FEATURES_SEED_IDS.GYM_ONE_ID]),
        findGlobalFlagById: jest.fn().mockResolvedValue(seed),
      },
      writeRepo: { createGlobalFlag, syncTenantOverrides, recordEventAndAudit },
    });
    const orch = moduleRef.get(SuperadminFeaturesManagementOrchestratorService);

    const res = await orch.createFlag(
      {
        name: 'AI Workout Coach',
        description: 'Adaptive coaching suggestions',
        enabledTenantIds: [FEATURES_SEED_IDS.GYM_ONE_ID],
      },
      '550e8400-e29b-41d4-a716-446655442151',
    );
    expect(res.statusCode).toBe(HttpStatus.CREATED);
    expect(res.body.data.enabledTenantIds).toEqual([FEATURES_SEED_IDS.GYM_ONE_ID]);
    expect(syncTenantOverrides).toHaveBeenCalledWith(expect.any(Object), 'ai_workout_coach', [
      FEATURES_SEED_IDS.GYM_ONE_ID,
    ]);
    expect(recordEventAndAudit).toHaveBeenCalledWith(
      expect.any(Object),
      expect.objectContaining({ eventName: SUPERADMIN_FEATURES_EVENTS.FLAG_CREATED }),
    );

    const dupRef = await createFeaturesManagementTestHarness({
      readRepo: { existsGlobalFlagKey: jest.fn().mockResolvedValue(true) },
      writeRepo: {},
    });
    await expect(
      dupRef
        .get(SuperadminFeaturesManagementOrchestratorService)
        .createFlag({ name: 'AI Workout Coach' }, '550e8400-e29b-41d4-a716-446655442152'),
    ).rejects.toThrow(SuperadminFeatureDuplicateKeyException);

    const raceRef = await createFeaturesManagementTestHarness({
      readRepo: { existsGlobalFlagKey: jest.fn().mockResolvedValue(false) },
      writeRepo: { createGlobalFlag: jest.fn().mockRejectedValue({ code: '23505' }) },
    });
    await expect(
      raceRef
        .get(SuperadminFeaturesManagementOrchestratorService)
        .createFlag({ name: 'AI Workout Coach' }, '550e8400-e29b-41d4-a716-446655442153'),
    ).rejects.toThrow(SuperadminFeatureDuplicateKeyException);
  });

  it('rejects unknown canary tenant IDs, toggles under lock, and returns data: null on delete', async () => {
    const seed = buildFeatureFlagSeed({ isGlobalEnabled: false });
    const badTenantRef = await createFeaturesManagementTestHarness({
      readRepo: {
        existsGlobalFlagKey: jest.fn().mockResolvedValue(false),
        findActiveTenantIds: jest.fn().mockResolvedValue([]),
      },
      writeRepo: {},
    });
    await expect(
      badTenantRef
        .get(SuperadminFeaturesManagementOrchestratorService)
        .createFlag(
          { name: 'Beta Feature', enabledTenantIds: [FEATURES_SEED_IDS.GYM_TWO_ID] },
          '550e8400-e29b-41d4-a716-446655442154',
        ),
    ).rejects.toThrow(SuperadminFeatureInvalidTenantsException);

    const toggledSeed = buildFeatureFlagSeed({ isGlobalEnabled: true });
    const softDeleteFlagAndOverrides = jest.fn().mockResolvedValue(undefined);
    const ref = await createFeaturesManagementTestHarness({
      readRepo: { findGlobalFlagById: jest.fn().mockResolvedValue(toggledSeed) },
      writeRepo: {
        lockGlobalFlagById: jest.fn().mockResolvedValue({
          id: seed.id,
          flag_key: seed.flagKey,
          is_enabled: false,
          description: seed.description,
          config_json: { name: seed.name },
        }),
        updateGlobalFlag: jest.fn().mockResolvedValue(undefined),
        softDeleteFlagAndOverrides,
        recordEventAndAudit: jest.fn().mockResolvedValue(undefined),
      },
    });
    const orch = ref.get(SuperadminFeaturesManagementOrchestratorService);

    const toggleRes = await orch.toggleFlag(seed.id, '550e8400-e29b-41d4-a716-446655442155');
    expect(toggleRes.body.data.isGlobalEnabled).toBe(true);

    const delRes = await orch.deleteFlag(seed.id, '550e8400-e29b-41d4-a716-446655442156');
    expect(delRes.statusCode).toBe(HttpStatus.OK);
    expect(delRes.body.data).toBeNull();
    expect(softDeleteFlagAndOverrides).toHaveBeenCalledWith(
      expect.any(Object),
      seed.id,
      seed.flagKey,
    );
  });

  it('throws 404 for missing flag history and escapes PII-free RAG markdown', async () => {
    const ref = await createFeaturesManagementTestHarness({
      readRepo: { findGlobalFlagById: jest.fn().mockResolvedValue(null) },
      writeRepo: {},
    });
    await expect(
      ref
        .get(SuperadminFeaturesManagementQueryService)
        .getFlagHistory(FEATURES_SEED_IDS.FLAG_GLOBAL_ID),
    ).rejects.toThrow(SuperadminFeatureNotFoundException);

    const md = mapFeaturesOverviewToRag({
      flags: [
        {
          id: FEATURES_SEED_IDS.FLAG_GLOBAL_ID,
          name: 'Beta | AI\nCoach',
          description: 'desc',
          isGlobalEnabled: false,
          enabledTenantIds: [FEATURES_SEED_IDS.GYM_ONE_ID],
        },
      ],
      notes: [],
    });
    expect(md).toContain('Beta \\| AI Coach');
    expect(md).toContain('Canary Gyms: 1');
    expect(md).not.toContain(FEATURES_SEED_IDS.GYM_ONE_ID);
  });

  it('rejects empty and whitespace-only update payloads before emitting events', async () => {
    const ref = await createFeaturesManagementTestHarness({ readRepo: {}, writeRepo: {} });
    const orch = ref.get(SuperadminFeaturesManagementOrchestratorService);

    await expect(
      orch.updateFlag(
        FEATURES_SEED_IDS.FLAG_GLOBAL_ID,
        {},
        '550e8400-e29b-41d4-a716-446655442157',
      ),
    ).rejects.toThrow(SuperadminFeatureInvalidPayloadException);

    await expect(
      orch.updateFlag(
        FEATURES_SEED_IDS.FLAG_GLOBAL_ID,
        { name: '   ' },
        '550e8400-e29b-41d4-a716-446655442158',
      ),
    ).rejects.toThrow(SuperadminFeatureInvalidPayloadException);
  });
});
