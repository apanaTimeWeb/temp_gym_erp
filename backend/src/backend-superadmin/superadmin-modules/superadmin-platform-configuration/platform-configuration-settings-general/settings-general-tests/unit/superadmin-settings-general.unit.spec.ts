// RESPONSIBILITY: Offline unit tests covering domain validation, redaction, encryption, and governance buckets (Gate 8).
// FLOW: Jest -> settings-general.harness -> query/orchestrator assertions with zero live DB or Redis.

import { HttpStatus } from '@nestjs/common';

import {
  buildGovernanceBuckets,
  buildUpdatedSettingJson,
  extractSettingDisplayValue,
  PlatformSettingDomainModel,
} from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-domain/superadmin-settings-general.domain';
import {
  SuperadminSettingInvalidValueException,
  SuperadminSettingNotFoundException,
} from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-exceptions/superadmin-settings-general.exceptions';
import { mapSettingsToRag } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-mappers/superadmin-settings-general-rag.mapper';
import { SuperadminSettingsGeneralOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-services/superadmin-settings-general-orchestrator.service';
import { SuperadminSettingsGeneralQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-services/superadmin-settings-general-query.service';
import { createSettingsGeneralTestHarness } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-tests/harness/settings-general.harness';
import {
  buildPlatformSettingSeed,
  SETTINGS_GENERAL_SEED_IDS,
} from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-tests/harness/settings-general.seed';

import type { RawPlatformSettingRow } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-types/superadmin-settings-general.types';

function makeRaw(overrides?: Partial<RawPlatformSettingRow>): RawPlatformSettingRow {
  const now = new Date('2026-12-23T12:00:00.000Z');
  return {
    id: SETTINGS_GENERAL_SEED_IDS.MAINTENANCE_ID,
    setting_key: 'PLATFORM_MAINTENANCE_MODE',
    setting_value_json: { value: false },
    description: 'Toggle maintenance',
    category: 'System',
    data_type: 'boolean',
    is_sensitive: false,
    value_encrypted: null,
    created_at: now,
    updated_at: now,
    ...overrides,
  };
}

describe('SuperadminSettingsGeneral unit', () => {
  it('redacts sensitive values in wire output, governance buckets, and RAG markdown', async () => {
    const secret = buildPlatformSettingSeed({
      id: SETTINGS_GENERAL_SEED_IDS.WEBHOOK_SECRET_ID,
      key: 'STRIPE_WEBHOOK_SECRET',
      valueJson: { value: 'whsec_should_never_leak' },
      category: 'Integrations',
      dataType: 'string',
      isSensitiveFlag: true,
      hasEncryptedValue: true,
    });
    const moduleRef = await createSettingsGeneralTestHarness({
      readRepo: { listSettings: async () => [secret] },
      writeRepo: {},
    });
    const querySvc = moduleRef.get(SuperadminSettingsGeneralQueryService);

    const list = await querySvc.listSettings();
    const gov = await querySvc.getGovernanceOverview();
    const rag = mapSettingsToRag(list);

    expect(list[0]?.value).toBe('');
    expect(extractSettingDisplayValue(secret)).toBe('');
    expect(gov.security).toEqual([{ label: 'STRIPE_WEBHOOK_SECRET', value: 'Configured' }]);
    expect(rag).toContain('[REDACTED_OR_EMPTY]');
    expect(rag).not.toContain('whsec_should_never_leak');
    expect(buildGovernanceBuckets([]).billing).toEqual([]);
  });

  it('encrypts sensitive updates without leaking plaintext into audit/outbox or response', async () => {
    const secretRow = makeRaw({
      id: SETTINGS_GENERAL_SEED_IDS.WEBHOOK_SECRET_ID,
      setting_key: 'STRIPE_WEBHOOK_SECRET',
      setting_value_json: {},
      category: 'Integrations',
      data_type: 'string',
      is_sensitive: true,
    });
    const updateSensitiveSetting = jest.fn(async () => undefined);
    const recordEventAndAudit = jest.fn(async () => undefined);
    const moduleRef = await createSettingsGeneralTestHarness({
      readRepo: {
        findActiveById: async () =>
          buildPlatformSettingSeed({
            id: secretRow.id,
            key: secretRow.setting_key,
            valueJson: {},
            category: 'Integrations',
            dataType: 'string',
            isSensitiveFlag: true,
            hasEncryptedValue: true,
          }),
      },
      writeRepo: {
        lockActiveById: async () => secretRow,
        updateSensitiveSetting,
        recordEventAndAudit,
      },
      encrypt: () => 'v1:iv:tag:cipher-only',
    });
    const orch = moduleRef.get(SuperadminSettingsGeneralOrchestratorService);
    const res = await orch.updateSetting(
      secretRow.id,
      { value: 'whsec_top_secret_value' },
      '550e8400-e29b-41d4-a716-446655442411',
    );

    expect(res.statusCode).toBe(HttpStatus.OK);
    expect(res.body.data.value).toBe('');
    expect(updateSensitiveSetting).toHaveBeenCalledWith({}, secretRow.id, 'v1:iv:tag:cipher-only');
    expect(JSON.stringify(recordEventAndAudit.mock.calls)).not.toContain('whsec_top_secret_value');
    expect(JSON.stringify(recordEventAndAudit.mock.calls)).not.toContain('cipher-only');
  });

  it('rejects invalid typed values and missing rows with proper exceptions', async () => {
    const numRow = makeRaw({
      id: SETTINGS_GENERAL_SEED_IDS.TRIAL_DAYS_ID,
      setting_key: 'DEFAULT_TRIAL_DAYS',
      data_type: 'number',
      setting_value_json: { value: 14 },
    });
    const moduleRef = await createSettingsGeneralTestHarness({
      readRepo: {},
      writeRepo: {
        lockActiveById: async (_m, id) => (id === numRow.id ? numRow : null),
      },
    });
    const orch = moduleRef.get(SuperadminSettingsGeneralOrchestratorService);

    await expect(
      orch.updateSetting(
        numRow.id,
        { value: 'not-a-number' },
        '550e8400-e29b-41d4-a716-446655442412',
      ),
    ).rejects.toThrow(SuperadminSettingInvalidValueException);

    await expect(
      orch.updateSetting(
        '99000000-0000-4000-8000-000000002499',
        { value: '10' },
        '550e8400-e29b-41d4-a716-446655442413',
      ),
    ).rejects.toThrow(SuperadminSettingNotFoundException);

    expect(buildUpdatedSettingJson({ taxRate: 18 }, 'number', '12')).toEqual({
      taxRate: 12,
      value: 12,
    });
  });

  it('BUG-0270: handles non-object JSONB primitives, arrays, and null without char-index spread or crashes', () => {
    const primitive = 'initial' as unknown as Record<string, unknown>;
    const arr = ['a', 'b'] as unknown as Record<string, unknown>;
    expect(buildUpdatedSettingJson(primitive, 'string', 'updated')).toEqual({ value: 'updated' });
    expect(buildUpdatedSettingJson(arr, 'number', '42')).toEqual({ value: 42 });
    expect(buildUpdatedSettingJson(null, 'boolean', 'true')).toEqual({ value: true });

    const primModel = buildPlatformSettingSeed({
      id: SETTINGS_GENERAL_SEED_IDS.TRIAL_DAYS_ID,
      key: 'LEGACY_PRIMITIVE',
      valueJson: primitive,
      category: 'General',
      dataType: 'string',
      isSensitiveFlag: false,
      hasEncryptedValue: false,
    });
    const nullModel = new PlatformSettingDomainModel(
      SETTINGS_GENERAL_SEED_IDS.TRIAL_DAYS_ID,
      'LEGACY_NULL',
      null as unknown as Record<string, unknown>,
      null,
      'General',
      'string',
      false,
      false,
      new Date('2026-12-23T12:00:00.000Z'),
      new Date('2026-12-23T12:00:00.000Z'),
    );
    expect(extractSettingDisplayValue(primModel)).toBe('initial');
    expect(extractSettingDisplayValue(nullModel)).toBe('');
  });

  it('BUG-0348: skips DB write and duplicate outbox/audit event on identical non-sensitive PATCH', async () => {
    const numRow = makeRaw({
      id: SETTINGS_GENERAL_SEED_IDS.TRIAL_DAYS_ID,
      setting_key: 'DEFAULT_TRIAL_DAYS',
      data_type: 'number',
      setting_value_json: { value: 14 },
    });
    const updateNonSensitiveSetting = jest.fn(async () => undefined);
    const recordEventAndAudit = jest.fn(async () => undefined);
    const moduleRef = await createSettingsGeneralTestHarness({
      readRepo: {
        findActiveById: async () =>
          buildPlatformSettingSeed({
            id: numRow.id,
            key: numRow.setting_key,
            valueJson: { value: 14 },
            category: 'System',
            dataType: 'number',
            isSensitiveFlag: false,
            hasEncryptedValue: false,
          }),
      },
      writeRepo: {
        lockActiveById: async () => numRow,
        updateNonSensitiveSetting,
        recordEventAndAudit,
      },
    });
    const orch = moduleRef.get(SuperadminSettingsGeneralOrchestratorService);
    const res = await orch.updateSetting(
      numRow.id,
      { value: '14' },
      '550e8400-e29b-41d4-a716-446655442419',
    );
    expect(res.statusCode).toBe(HttpStatus.OK);
    expect(updateNonSensitiveSetting).not.toHaveBeenCalled();
    expect(recordEventAndAudit).not.toHaveBeenCalled();
  });
});
