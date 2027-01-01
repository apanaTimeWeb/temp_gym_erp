// RESPONSIBILITY: Atomic orchestrator for PATCH /api/v1/manager/settings with timezone/URL guards, deadlock-safe locks, and outbox events (Rules 8, 41, 71, 103, 106).
// FLOW: CommandController -> Orchestrator -> IdempotencyService -> UnitOfWork(TX + outbox + audit) -> onAfterCommit cache bump.

import { HttpStatus, Injectable, Logger } from '@nestjs/common';

import { isValidIanaTimezone } from '@/core/utils/date-timezone.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService, type IdempotencyResult } from '@/infrastructure/redis/idempotency.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  BUSINESS_SETTINGS_CACHE_CONFIG,
  BUSINESS_SETTINGS_DEFAULT_TIMEZONE,
  BUSINESS_SETTINGS_MESSAGES,
  BUSINESS_SETTINGS_SECTION_KEYS,
} from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-constants/manager-business-settings.constants';
import { isSafeOptionalHttpUrl } from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-domain/manager-business-settings.domain';
import {
  BusinessSettingsEmptyUpdateException,
  BusinessSettingsInvalidTimezoneException,
  BusinessSettingsInvalidUrlException,
  BusinessSettingsMutationFailedException,
} from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-exceptions/manager-business-settings.exceptions';
import { mapRowsToBusinessSettings } from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-mappers/manager-business-settings.mapper';
import { ManagerBusinessSettingsReadRepository } from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-repositories/manager-business-settings-read.repository';
import { ManagerBusinessSettingsWriteRepository } from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-repositories/manager-business-settings-write.repository';

import type { UpdateBusinessSettingsDto } from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-dto/manager-business-settings-write.dto';
import type {
  BusinessSettingsSectionKey,
  ManagerAllSettingsWire,
} from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-types/manager-business-settings.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

type ApiBody<T> = { success: true; message: string; data: T; requestId: string };

/** Mutating workflow orchestrator enforcing Rule 103 idempotency, IANA timezone sync, and URL safety. */
@Injectable()
export class ManagerBusinessSettingsOrchestratorService {
  private readonly logger = new Logger(ManagerBusinessSettingsOrchestratorService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly redisCache: RedisCacheService,
    private readonly readRepo: ManagerBusinessSettingsReadRepository,
    private readonly writeRepo: ManagerBusinessSettingsWriteRepository,
  ) {}

  private collectUpdates(dto: UpdateBusinessSettingsDto): Array<[BusinessSettingsSectionKey, Record<string, unknown>]> {
    const entries: Array<[BusinessSettingsSectionKey, Record<string, unknown>]> = [];
    if (dto.preferences !== undefined) {
      entries.push([BUSINESS_SETTINGS_SECTION_KEYS.PREFERENCES, { ...dto.preferences }]);
    }
    if (dto.gymProfile !== undefined) {
      entries.push([BUSINESS_SETTINGS_SECTION_KEYS.GYM_PROFILE, { ...dto.gymProfile }]);
    }
    if (dto.operatingHours !== undefined) {
      entries.push([BUSINESS_SETTINGS_SECTION_KEYS.OPERATING_HOURS, { items: dto.operatingHours }]);
    }
    if (dto.membershipSettings !== undefined) {
      entries.push([BUSINESS_SETTINGS_SECTION_KEYS.MEMBERSHIP_SETTINGS, { ...dto.membershipSettings }]);
    }
    if (dto.notificationTemplates !== undefined) {
      entries.push([BUSINESS_SETTINGS_SECTION_KEYS.NOTIFICATION_TEMPLATES, { items: dto.notificationTemplates }]);
    }
    return entries;
  }

  private assertPreconditions(dto: UpdateBusinessSettingsDto, count: number): void {
    if (count === 0) throw new BusinessSettingsEmptyUpdateException();
    if (dto.preferences && !isValidIanaTimezone(dto.preferences.timezone)) {
      throw new BusinessSettingsInvalidTimezoneException();
    }
    if (
      dto.gymProfile &&
      (!isSafeOptionalHttpUrl(dto.gymProfile.website) || !isSafeOptionalHttpUrl(dto.gymProfile.logoUrl))
    ) {
      throw new BusinessSettingsInvalidUrlException();
    }
  }

  private async invalidateCache(gymId: string): Promise<void> {
    const verKey = this.redisCache.buildKey(
      BUSINESS_SETTINGS_CACHE_CONFIG.NAMESPACE,
      gymId,
      BUSINESS_SETTINGS_CACHE_CONFIG.VERSION_KEY,
    );
    await this.redisCache.set(verKey, generateUuidV4(), BUSINESS_SETTINGS_CACHE_CONFIG.TTL_SECONDS * 24);
  }

  /** Atomically updates supplied settings sections and syncs authoritative business_timezone. */
  async updateSettings(
    actor: AuthenticatedActor,
    dto: UpdateBusinessSettingsDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<ManagerAllSettingsWire>>> {
    const updates = this.collectUpdates(dto);
    this.assertPreconditions(dto, updates.length);

    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      {
        dataSource: ds,
        actorId: actor.userId,
        tenantScope: gymId,
        endpoint: 'PATCH /api/v1/manager/settings',
        idempotencyKey,
        payload: dto,
      },
      async () => {
        try {
          const data = await this.unitOfWork.execute(ds, async (session) => {
            const keys = updates.map(([key]) => key);
            const locked = await this.writeRepo.lockSections(session.manager, gymId, keys);
            const requestedTz = dto.preferences?.timezone?.trim();
            const currentTz = requestedTz
              ? requestedTz
              : (await this.readRepo.findGymTimezone(gymId, session.manager)) ??
                locked.find((row) => row.business_timezone?.trim())?.business_timezone?.trim() ??
                BUSINESS_SETTINGS_DEFAULT_TIMEZONE;
            const nextTz = requestedTz || currentTz;

            const lockedMap = new Map(locked.map((row) => [row.setting_key, row]));
            const canonical = (val: unknown): string => {
              if (Array.isArray(val)) return `[${val.map(canonical).join(',')}]`;
              if (val && typeof val === 'object') {
                const rec = val as Record<string, unknown>;
                return `{${Object.keys(rec).filter((k) => rec[k] !== undefined).sort().map((k) => `${JSON.stringify(k)}:${canonical(rec[k])}`).join(',')}}`;
              }
              return JSON.stringify(val ?? null);
            };
            const changedKeys: BusinessSettingsSectionKey[] = [];
            for (const [key, payload] of updates) {
              const existing = lockedMap.get(key);
              const tzUnchanged = !requestedTz || existing?.business_timezone === nextTz;
              if (existing && tzUnchanged && canonical(existing.setting_value_json) === canonical(payload)) {
                continue;
              }
              await this.writeRepo.upsertSection(session.manager, gymId, key, payload, nextTz);
              changedKeys.push(key);
            }
            if (dto.preferences?.timezone && (changedKeys.length > 0 || locked.some((r) => r.business_timezone !== nextTz))) {
              await this.writeRepo.syncBusinessTimezone(session.manager, gymId, nextTz);
            }
            if (changedKeys.length > 0) {
              await this.writeRepo.recordEventAndAudit(session.manager, {
                gymId,
                branchId,
                actorId: actor.userId,
                actorRole: actor.role,
                correlationId: requestId,
                updatedSections: changedKeys,
              });
              session.onAfterCommit(() => this.invalidateCache(gymId));
            }

            const freshRows = await this.readRepo.findAllSections(gymId, session.manager);
            return mapRowsToBusinessSettings(freshRows);
          });

          return {
            statusCode: HttpStatus.OK,
            body: {
              success: true,
              message: BUSINESS_SETTINGS_MESSAGES.UPDATED,
              data,
              requestId,
            },
          };
        } catch (error) {
          if (
            error instanceof BusinessSettingsEmptyUpdateException ||
            error instanceof BusinessSettingsInvalidTimezoneException ||
            error instanceof BusinessSettingsInvalidUrlException
          ) {
            throw error;
          }
          this.logger.error(
            `Business settings update failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
          );
          throw new BusinessSettingsMutationFailedException();
        }
      },
    );
  }
}
