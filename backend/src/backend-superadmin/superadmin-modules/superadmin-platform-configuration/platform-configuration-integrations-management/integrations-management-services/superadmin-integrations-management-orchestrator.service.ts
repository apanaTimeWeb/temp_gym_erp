// RESPONSIBILITY: Mints hashed developer API keys idempotently while keeping plaintext secretKey strictly ephemeral (Rules 8A.1, 52, 103).
// FLOW: CommandController -> Orchestrator -> IdempotencyService (redacted body) -> UnitOfWork -> WriteRepo -> one-time secret response.

import { HttpStatus, Injectable } from '@nestjs/common';

import { sanitizePlainText } from '@/core/utils/sanitization.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import {
  INTEGRATIONS_MANAGEMENT_LIMITS,
  REDACTED_ONE_TIME_SECRET,
  SUPERADMIN_INTEGRATIONS_EVENTS,
} from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-integrations-management/integrations-management-constants/superadmin-integrations-management.constants';
import {
  isPgUniqueViolation,
  mintDeveloperApiSecret,
  normalizeKeyScopes,
} from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-integrations-management/integrations-management-domain/superadmin-integrations-management.domain';
import {
  SuperadminIntegrationDuplicateKeyException,
  SuperadminIntegrationInvalidLabelException,
  SuperadminIntegrationInvalidTenantException,
} from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-integrations-management/integrations-management-exceptions/superadmin-integrations-management.exceptions';
import { SuperadminIntegrationsManagementReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-integrations-management/integrations-management-repositories/superadmin-integrations-management-read.repository';
import { SuperadminIntegrationsManagementWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-integrations-management/integrations-management-repositories/superadmin-integrations-management-write.repository';

import type { SuperadminGenerateApiKeyDto } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-integrations-management/integrations-management-dto/superadmin-integrations-management-create-key.dto';
import type {
  GenerateApiKeyResultWire,
  IdempotentIntegrationsCommandResult,
} from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-integrations-management/integrations-management-types/superadmin-integrations-management.types';

/** Command orchestrator guaranteeing zero plaintext API secrets ever hit PostgreSQL (incl. idempotency_keys). */
@Injectable()
export class SuperadminIntegrationsManagementOrchestratorService {
  constructor(
    private readonly masterDb: MasterDataSourceProvider,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: SuperadminIntegrationsManagementReadRepository,
    private readonly writeRepo: SuperadminIntegrationsManagementWriteRepository,
  ) {}

  /** Creates a tenant-bound SHA-256-hashed API key; returns plaintext secretKey ONCE only on fresh creation. */
  async generateApiKey(
    dto: SuperadminGenerateApiKeyDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotentIntegrationsCommandResult<GenerateApiKeyResultWire>> {
    const actor = this.tenantContext.requireActor();
    const requestId = this.tenantContext.getRequestId();
    const dataSource = await this.masterDb.getDataSource();
    const cleanLabel = sanitizePlainText(dto.label).trim();
    if (cleanLabel.length < INTEGRATIONS_MANAGEMENT_LIMITS.MIN_LABEL_LENGTH) {
      throw new SuperadminIntegrationInvalidLabelException();
    }
    const scopes = normalizeKeyScopes(dto.scopes);

    // Ephemeral in-memory variable so idempotency_keys.response_body stores redacted sentinel only (Rule 52).
    let ephemeralSecret: string | null = null;

    const result = await this.idempotency.executeOnce(
      {
        dataSource,
        actorId: actor.userId,
        tenantScope: 'PLATFORM_SCOPED',
        endpoint: 'POST /api/v1/superadmin/integrations/keys',
        idempotencyKey,
        payload: { label: cleanLabel, tenantId: dto.tenantId, scopes },
      },
      async () => {
        const minted = mintDeveloperApiSecret();
        try {
          const created = await this.unitOfWork.execute(dataSource, async (session) => {
            const tenant = await this.readRepo.findActiveTenantById(dto.tenantId, session.manager);
            if (!tenant) throw new SuperadminIntegrationInvalidTenantException();
            const integrationId = await this.writeRepo.ensureDeveloperApiIntegration(
              session.manager,
            );
            const saved = await this.writeRepo.insertApiKey(session.manager, {
              integrationId,
              gymId: tenant.id,
              label: cleanLabel,
              scopes,
              keyPrefix: minted.keyPrefix,
              keyHash: minted.keyHash,
            });
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: SUPERADMIN_INTEGRATIONS_EVENTS.API_KEY_CREATED,
              keyId: saved.id,
              gymId: tenant.id,
              actorId: actor.userId,
              actorRole: actor.role,
              correlationId: requestId,
              payload: {
                keyId: saved.id,
                gymId: tenant.id,
                keyPrefix: minted.keyPrefix,
                scopes,
              },
            });
            return {
              id: saved.id,
              tenant: tenant.name,
              label: cleanLabel,
              status: 'ACTIVE',
              lastUsed: null,
              rateLimit: saved.rateLimitLabel,
            };
          });
          ephemeralSecret = minted.secretKey;
          return {
            statusCode: HttpStatus.CREATED,
            body: {
              success: true as const,
              message: 'API key generated successfully.',
              data: { key: created, secretKey: REDACTED_ONE_TIME_SECRET },
              requestId,
            },
          };
        } catch (err) {
          if (isPgUniqueViolation(err)) {
            throw new SuperadminIntegrationDuplicateKeyException();
          }
          throw err;
        }
      },
    );

    if (!result.replayed && ephemeralSecret !== null) {
      return {
        ...result,
        body: {
          ...result.body,
          data: { ...result.body.data, secretKey: ephemeralSecret },
        },
      };
    }
    return result;
  }
}
