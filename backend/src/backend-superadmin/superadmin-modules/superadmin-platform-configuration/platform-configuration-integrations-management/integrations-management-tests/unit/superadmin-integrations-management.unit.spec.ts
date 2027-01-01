// RESPONSIBILITY: Unit tests for SHA-256 hashing, ephemeral secret handling, invalid tenant denial, 23505 handling, and RAG escaping (Rules 52, 101, 117).
// FLOW: Isolated harness -> Orchestrator / Domain / Mapper -> verifies integrations-management invariants.

import { HttpStatus } from '@nestjs/common';

import {
  REDACTED_ONE_TIME_SECRET,
  SUPERADMIN_INTEGRATIONS_EVENTS,
} from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-integrations-management/integrations-management-constants/superadmin-integrations-management.constants';
import {
  hashApiSecret,
  mintDeveloperApiSecret,
  normalizeKeyScopes,
  resolveIntegrationStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-integrations-management/integrations-management-domain/superadmin-integrations-management.domain';
import {
  SuperadminIntegrationDuplicateKeyException,
  SuperadminIntegrationInvalidLabelException,
  SuperadminIntegrationInvalidTenantException,
} from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-integrations-management/integrations-management-exceptions/superadmin-integrations-management.exceptions';
import { mapIntegrationsOverviewToRag } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-integrations-management/integrations-management-mappers/superadmin-integrations-management-rag.mapper';
import { SuperadminIntegrationsManagementOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-integrations-management/integrations-management-services/superadmin-integrations-management-orchestrator.service';
import { createIntegrationsManagementTestHarness } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-integrations-management/integrations-management-tests/harness/integrations-management.harness';
import { INTEGRATIONS_SEED_IDS } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-integrations-management/integrations-management-tests/harness/integrations-management.seed';

describe('SuperadminIntegrationsManagement unit', () => {
  it('mints sk_live_ secret with deterministic SHA-256 hash and normalizes scopes', () => {
    const minted = mintDeveloperApiSecret();
    expect(minted.secretKey.startsWith('sk_live_')).toBe(true);
    expect(minted.keyPrefix).toBe(minted.secretKey.slice(0, 12));
    expect(minted.keyHash).toBe(hashApiSecret(minted.secretKey));
    expect(minted.keyHash).not.toBe(minted.secretKey);
    expect(normalizeKeyScopes(['WRITE', 'READ', 'WRITE'])).toEqual(['READ', 'WRITE']);
  });

  it('returns plaintext secret once, stores hash only in DB & redacted sentinel in idempotency/audit/outbox', async () => {
    let persistedIdempotencyBody: unknown = null;
    const insertApiKey = jest.fn().mockResolvedValue({ id: 'key-1', rateLimitLabel: '100/min' });
    const recordEventAndAudit = jest.fn().mockResolvedValue(undefined);

    const ref = await createIntegrationsManagementTestHarness({
      readRepo: {
        findActiveTenantById: jest
          .fn()
          .mockResolvedValue({ id: INTEGRATIONS_SEED_IDS.GYM_ID, name: 'Pulse Gym' }),
      },
      writeRepo: {
        ensureDeveloperApiIntegration: jest.fn().mockResolvedValue('int-dev-1'),
        insertApiKey,
        recordEventAndAudit,
      },
    });
    const orch = ref.get(SuperadminIntegrationsManagementOrchestratorService);
    const idempotency = (orch as unknown as { idempotency: { executeOnce: jest.Mock } })
      .idempotency;
    idempotency.executeOnce = jest.fn(
      async (
        _in: unknown,
        fn: () => Promise<{ statusCode: number; body: Record<string, unknown> }>,
      ) => {
        const out = await fn();
        persistedIdempotencyBody = JSON.parse(JSON.stringify(out.body));
        return { replayed: false, ...out };
      },
    );

    const res = await orch.generateApiKey(
      { label: 'Zapier Hook', tenantId: INTEGRATIONS_SEED_IDS.GYM_ID, scopes: ['READ', 'WRITE'] },
      '550e8400-e29b-41d4-a716-446655442251',
    );
    expect(res.statusCode).toBe(HttpStatus.CREATED);
    expect(res.body.data.secretKey.startsWith('sk_live_')).toBe(true);
    expect(JSON.stringify(persistedIdempotencyBody)).toContain(REDACTED_ONE_TIME_SECRET);
    expect(JSON.stringify(persistedIdempotencyBody)).not.toContain(res.body.data.secretKey);
    expect(insertApiKey).toHaveBeenCalledWith(
      expect.any(Object),
      expect.objectContaining({
        keyHash: hashApiSecret(res.body.data.secretKey),
      }),
    );
    expect(recordEventAndAudit).toHaveBeenCalledWith(
      expect.any(Object),
      expect.objectContaining({ eventName: SUPERADMIN_INTEGRATIONS_EVENTS.API_KEY_CREATED }),
    );
    expect(JSON.stringify(recordEventAndAudit.mock.calls)).not.toContain(res.body.data.secretKey);
  });

  it('rejects unknown tenants with 400 and maps hash collision 23505 to 409', async () => {
    const missingRef = await createIntegrationsManagementTestHarness({
      readRepo: { findActiveTenantById: jest.fn().mockResolvedValue(null) },
      writeRepo: {},
    });
    await expect(
      missingRef
        .get(SuperadminIntegrationsManagementOrchestratorService)
        .generateApiKey(
          { label: 'Bad Tenant', tenantId: INTEGRATIONS_SEED_IDS.GYM_ID, scopes: ['READ'] },
          '550e8400-e29b-41d4-a716-446655442252',
        ),
    ).rejects.toThrow(SuperadminIntegrationInvalidTenantException);

    const raceRef = await createIntegrationsManagementTestHarness({
      readRepo: {
        findActiveTenantById: jest
          .fn()
          .mockResolvedValue({ id: INTEGRATIONS_SEED_IDS.GYM_ID, name: 'Pulse Gym' }),
      },
      writeRepo: {
        ensureDeveloperApiIntegration: jest.fn().mockResolvedValue('int-1'),
        insertApiKey: jest.fn().mockRejectedValue({ driverError: { code: '23505' } }),
      },
    });
    await expect(
      raceRef
        .get(SuperadminIntegrationsManagementOrchestratorService)
        .generateApiKey(
          { label: 'Race Key', tenantId: INTEGRATIONS_SEED_IDS.GYM_ID, scopes: ['READ'] },
          '550e8400-e29b-41d4-a716-446655442253',
        ),
    ).rejects.toThrow(SuperadminIntegrationDuplicateKeyException);
  });

  it('escapes pipes/newlines and omits key labels/secrets from RAG markdown', () => {
    const md = mapIntegrationsOverviewToRag({
      tenants: [],
      integrations: [
        {
          name: 'Stripe | Pay\nLine2',
          type: 'PAYMENT',
          status: 'CONNECTED',
          lastEvent: null,
          failedEvents: 1,
          health: 99,
        },
      ],
      webhooks: [],
      keys: [
        {
          id: 'k1',
          tenant: 'Pulse',
          label: 'SECRET_LABEL',
          status: 'ACTIVE',
          lastUsed: null,
          rateLimit: '100/min',
        },
      ],
    });
    expect(md).toContain('Stripe \\| Pay Line2');
    expect(md).toContain('Active API Keys: 1');
    expect(md).not.toContain('SECRET_LABEL');
  });

  it('resolves disabled integrations to DISABLED instead of REVOKED (BUG-0052)', () => {
    expect(resolveIntegrationStatus(false, { status: 'CONNECTED' })).toBe('DISABLED');
    expect(resolveIntegrationStatus(true, { status: 'DEGRADED' })).toBe('DEGRADED');
    expect(resolveIntegrationStatus(true, null)).toBe('CONNECTED');
  });

  it('BUG-0352: rejects whitespace-only or tag-only labels shorter than 3 visible characters', async () => {
    const ref = await createIntegrationsManagementTestHarness({ readRepo: {}, writeRepo: {} });
    const orch = ref.get(SuperadminIntegrationsManagementOrchestratorService);

    await expect(
      orch.generateApiKey(
        { label: '   ', tenantId: INTEGRATIONS_SEED_IDS.GYM_ID, scopes: ['READ'] },
        '550e8400-e29b-41d4-a716-446655442254',
      ),
    ).rejects.toThrow(SuperadminIntegrationInvalidLabelException);
  });
});
