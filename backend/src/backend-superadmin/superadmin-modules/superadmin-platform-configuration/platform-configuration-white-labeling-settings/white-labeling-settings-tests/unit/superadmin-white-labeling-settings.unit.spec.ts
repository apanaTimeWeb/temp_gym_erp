// RESPONSIBILITY: Offline unit tests covering enum mapping, wildcard escaping, transitions, RAG, and 404 (Gate 8).
// FLOW: Jest -> white-labeling-settings.harness -> query/orchestrator assertions.

import { HttpStatus } from '@nestjs/common';

import {
  PlatformDomainSslStatus,
  PlatformDomainStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-constants/superadmin-white-labeling-settings.enums';
import {
  escapeLikePattern,
  resolveStatusTransition,
  toDbStatusFilterValues,
  toWireDomainStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-domain/superadmin-white-labeling-settings.domain';
import { SuperadminWhiteLabelDomainNotFoundException } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-exceptions/superadmin-white-labeling-settings.exceptions';
import { mapWhiteLabelDomainsToRag } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-mappers/superadmin-white-labeling-settings-rag.mapper';
import { SuperadminWhiteLabelOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-services/superadmin-white-labeling-settings-orchestrator.service';
import { SuperadminWhiteLabelQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-services/superadmin-white-labeling-settings-query.service';
import { createWhiteLabelTestHarness } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-tests/harness/white-labeling-settings.harness';
import {
  buildCustomDomainSeed,
  WHITE_LABEL_SEED_IDS,
} from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-tests/harness/white-labeling-settings.seed';

describe('SuperadminWhiteLabelSettings unit', () => {
  it('maps DB enums accurately, omits null branding fields, and escapes RAG/LIKE inputs', async () => {
    const disabled = buildCustomDomainSeed({
      id: WHITE_LABEL_SEED_IDS.DOMAIN_DISABLED_ID,
      gymName: 'Gym | Pipe',
      domain: 'pipe.example.test',
      status: PlatformDomainStatus.DISABLED,
      sslStatus: PlatformDomainSslStatus.FAILED,
      logoUrl: null,
      primaryColor: null,
    });
    const moduleRef = await createWhiteLabelTestHarness({
      readRepo: { listDomains: async () => [disabled] },
      writeRepo: {},
    });
    const querySvc = moduleRef.get(SuperadminWhiteLabelQueryService);
    const rows = await querySvc.listDomains({ search: '50%_test', status: 'failed' });

    expect(rows[0]?.status).toBe('failed');
    expect(rows[0]?.sslStatus).toBe('failed');
    expect('logoUrl' in (rows[0] ?? {})).toBe(false);
    expect('primaryColor' in (rows[0] ?? {})).toBe(false);
    expect(toWireDomainStatus(PlatformDomainStatus.VERIFIED)).toBe('active');
    expect(toDbStatusFilterValues('failed')).toEqual([
      PlatformDomainStatus.FAILED,
      PlatformDomainStatus.DISABLED,
    ]);
    expect(escapeLikePattern('50%_\\x')).toBe('50\\%\\_\\\\x');
    expect(mapWhiteLabelDomainsToRag(rows)).toContain('Gym \\| Pipe');
  });

  it('transitions pending domain to active/issued and emits outbox + audit', async () => {
    const updateStatus = jest.fn(async () => undefined);
    const recordEventAndAudit = jest.fn(async () => undefined);
    const moduleRef = await createWhiteLabelTestHarness({
      readRepo: { findActiveById: async () => buildCustomDomainSeed() },
      writeRepo: {
        lockActiveById: async () => ({
          id: WHITE_LABEL_SEED_IDS.DOMAIN_PENDING_ID,
          gym_id: WHITE_LABEL_SEED_IDS.GYM_ID,
          domain: 'pending.example.test',
          status: PlatformDomainStatus.PENDING,
        }),
        updateStatus,
        recordEventAndAudit,
      },
    });
    const orch = moduleRef.get(SuperadminWhiteLabelOrchestratorService);
    const res = await orch.updateDomainStatus(
      WHITE_LABEL_SEED_IDS.DOMAIN_PENDING_ID,
      { status: 'active' },
      '550e8400-e29b-41d4-a716-446655442501',
    );

    expect(res.statusCode).toBe(HttpStatus.OK);
    expect(res.body.data.status).toBe('active');
    expect(res.body.data.sslStatus).toBe('issued');
    expect(updateStatus).toHaveBeenCalledTimes(1);
    expect(recordEventAndAudit).toHaveBeenCalledTimes(1);
    expect(resolveStatusTransition('failed').verifiedAt).toBeNull();
  });

  it('throws 404 when custom domain is missing or soft-deleted', async () => {
    const moduleRef = await createWhiteLabelTestHarness({
      readRepo: {},
      writeRepo: { lockActiveById: async () => null },
    });
    const orch = moduleRef.get(SuperadminWhiteLabelOrchestratorService);
    await expect(
      orch.updateDomainStatus(
        '99000000-0000-4000-8000-000000002599',
        { status: 'active' },
        '550e8400-e29b-41d4-a716-446655442502',
      ),
    ).rejects.toThrow(SuperadminWhiteLabelDomainNotFoundException);
  });
});
