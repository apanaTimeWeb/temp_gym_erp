// RESPONSIBILITY: Orchestrates idempotent, encrypted platform setting updates inside UnitOfWork (Rules 8A.1, 53, 75, 103).
// FLOW: CommandController -> Orchestrator -> IdempotencyService -> UnitOfWork -> AesEncryptionService -> WriteRepo.

import { createHash } from 'node:crypto';

import { HttpStatus, Injectable } from '@nestjs/common';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { AesEncryptionService } from '@/infrastructure/encryption/aes-encryption.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import { SUPERADMIN_SETTINGS_EVENTS } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-constants/superadmin-settings-general.constants';
import {
  buildUpdatedSettingJson,
  isSensitiveSettingKey,
  isSettingValueValid,
  normalizeSettingDataType,
} from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-domain/superadmin-settings-general.domain';
import {
  SuperadminSettingInvalidValueException,
  SuperadminSettingNotFoundException,
} from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-exceptions/superadmin-settings-general.exceptions';
import { SuperadminSettingsGeneralMapper } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-mappers/superadmin-settings-general.mapper';
import { SuperadminSettingsGeneralReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-repositories/superadmin-settings-general-read.repository';
import { SuperadminSettingsGeneralWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-repositories/superadmin-settings-general-write.repository';

import type { SuperadminSettingUpdateDto } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-dto/superadmin-settings-general-update.dto';
import type {
  IdempotentSettingsCommandResult,
  PlatformSettingWire,
} from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-types/superadmin-settings-general.types';

/** Command orchestrator encrypting sensitive keys at rest and hashing idempotency payload fingerprints. */
@Injectable()
export class SuperadminSettingsGeneralOrchestratorService {
  constructor(
    private readonly masterDb: MasterDataSourceProvider,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly tenantContext: TenantContextService,
    private readonly encryption: AesEncryptionService,
    private readonly readRepo: SuperadminSettingsGeneralReadRepository,
    private readonly writeRepo: SuperadminSettingsGeneralWriteRepository,
  ) {}

  /** Updates one platform setting under FOR UPDATE with SHA-256 payload fingerprinting (zero secret leakage). */
  async updateSetting(
    settingId: string,
    dto: SuperadminSettingUpdateDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotentSettingsCommandResult<PlatformSettingWire>> {
    const actor = this.tenantContext.requireActor();
    const requestId = this.tenantContext.getRequestId();
    const dataSource = await this.masterDb.getDataSource();
    // Hash submitted value so idempotency_keys detects payload mismatch without storing plaintext secrets.
    const valueFingerprint = createHash('sha256').update(dto.value).digest('hex');

    return this.idempotency.executeOnce(
      {
        dataSource,
        actorId: actor.userId,
        tenantScope: 'PLATFORM_SCOPED',
        endpoint: `PATCH /api/v1/superadmin/settings/${settingId}`,
        idempotencyKey,
        payload: { settingId, valueFingerprint },
      },
      async () => {
        const updated = await this.unitOfWork.execute(dataSource, async (session) => {
          const locked = await this.writeRepo.lockActiveById(session.manager, settingId);
          if (!locked) throw new SuperadminSettingNotFoundException(settingId);

          const dataType = normalizeSettingDataType(locked.data_type);
          const isSensitive =
            Boolean(locked.is_sensitive) || isSensitiveSettingKey(locked.setting_key);
          if (!isSettingValueValid(dataType, dto.value, isSensitive)) {
            throw new SuperadminSettingInvalidValueException();
          }

          if (isSensitive) {
            const encrypted = this.encryption.encrypt(dto.value);
            await this.writeRepo.updateSensitiveSetting(session.manager, settingId, encrypted);
          } else {
            const nextJson = buildUpdatedSettingJson(
              locked.setting_value_json,
              dataType,
              dto.value,
            );
            const existingRaw = locked.setting_value_json;
            const isSameValue =
              !locked.value_encrypted &&
              existingRaw !== null &&
              typeof existingRaw === 'object' &&
              !Array.isArray(existingRaw) &&
              Object.prototype.hasOwnProperty.call(existingRaw, 'value') &&
              existingRaw.value === nextJson.value &&
              existingRaw.taxRate === nextJson.taxRate;
            if (isSameValue) {
              const unchanged = await this.readRepo.findActiveById(settingId, session.manager);
              if (!unchanged) throw new SuperadminSettingNotFoundException(settingId);
              return unchanged;
            }
            await this.writeRepo.updateNonSensitiveSetting(session.manager, settingId, nextJson);
          }

          await this.writeRepo.recordEventAndAudit(session.manager, {
            eventName: SUPERADMIN_SETTINGS_EVENTS.UPDATED,
            settingId,
            actorId: actor.userId,
            actorRole: actor.role,
            correlationId: requestId,
            payload: {
              settingId,
              settingKey: locked.setting_key,
              category: locked.category,
              dataType,
              isSensitive,
              updated: true,
            },
          });

          const row = await this.readRepo.findActiveById(settingId, session.manager);
          if (!row) throw new SuperadminSettingNotFoundException(settingId);
          return row;
        });

        return {
          statusCode: HttpStatus.OK,
          body: {
            success: true as const,
            message: 'Setting updated successfully.',
            data: SuperadminSettingsGeneralMapper.toWire(updated),
            requestId,
          },
        };
      },
    );
  }
}
