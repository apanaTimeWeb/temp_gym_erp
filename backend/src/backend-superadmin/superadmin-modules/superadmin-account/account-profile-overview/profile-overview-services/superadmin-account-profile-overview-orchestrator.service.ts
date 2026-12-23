// RESPONSIBILITY: Orchestrates profile read, idempotent sanitized profile updates, and async full-data export queueing (Rules 8A.1, 8B, 46, 103).
// FLOW: Controllers -> Orchestrator -> ReadRepo / IdempotencyService -> UnitOfWork -> WriteRepo -> Mapper.

import { HttpStatus, Injectable } from '@nestjs/common';

import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { normalizePhone, sanitizePlainText } from '@/core/utils/sanitization.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import { SUPERADMIN_ACCOUNT_PROFILE_MESSAGES } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-profile-overview/profile-overview-constants/superadmin-account-profile-overview.constants';
import {
  SuperadminAccountProfileInvalidNameException,
  SuperadminAccountProfileInvalidPhoneException,
  SuperadminAccountProfileNotFoundException,
} from '@/backend-superadmin/superadmin-modules/superadmin-account/account-profile-overview/profile-overview-exceptions/superadmin-account-profile-overview.exceptions';
import { SuperadminAccountProfileOverviewMapper } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-profile-overview/profile-overview-mappers/superadmin-account-profile-overview.mapper';
import { SuperadminAccountProfileOverviewReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-profile-overview/profile-overview-repositories/superadmin-account-profile-overview-read.repository';
import { SuperadminAccountProfileOverviewWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-profile-overview/profile-overview-repositories/superadmin-account-profile-overview-write.repository';

import type { SuperadminAccountProfileUpdateDto } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-profile-overview/profile-overview-dto/superadmin-account-profile-overview-update.dto';
import type {
  SuperadminAccountProfileWireData,
  SuperadminProfileCommandResult,
} from '@/backend-superadmin/superadmin-modules/superadmin-account/account-profile-overview/profile-overview-types/superadmin-account-profile-overview.types';

/** Orchestrator owning Superadmin personal profile read/write and async export trigger. */
@Injectable()
export class SuperadminAccountProfileOverviewOrchestratorService {
  constructor(
    private readonly masterDb: MasterDataSourceProvider,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: SuperadminAccountProfileOverviewReadRepository,
    private readonly writeRepo: SuperadminAccountProfileOverviewWriteRepository,
  ) {}

  /** Returns the authenticated Superadmin's sanitized profile overview. */
  async getProfile(userId: string): Promise<SuperadminAccountProfileWireData> {
    const row = await this.readRepo.findProfileByUserId(userId);
    if (!row) {
      throw new SuperadminAccountProfileNotFoundException();
    }
    return SuperadminAccountProfileOverviewMapper.toWire(
      SuperadminAccountProfileOverviewMapper.toDomain(row),
    );
  }

  /** Sanitizes, deduplicates (Rule 103), updates profile atomically, and emits outbox + audit records. */
  async updateProfile(
    userId: string,
    dto: SuperadminAccountProfileUpdateDto,
    idempotencyKey: string | undefined,
  ): Promise<SuperadminProfileCommandResult<SuperadminAccountProfileWireData>> {
    const sanitizedName = sanitizePlainText(dto.name);
    if (sanitizedName.length < 2) {
      throw new SuperadminAccountProfileInvalidNameException();
    }

    const normalizedPhone = normalizePhone(dto.phone);
    const digits = normalizedPhone.replace(/\D/g, '');
    if (digits.length < 10 || digits.length > 15) {
      throw new SuperadminAccountProfileInvalidPhoneException();
    }

    const requestId = this.tenantContext.getRequestId();
    const ctx = getCurrentRequestContext();
    const dataSource = await this.masterDb.getDataSource();
    const normalizedPayload = {
      name: sanitizedName,
      phone: normalizedPhone,
      timezone: dto.timezone ?? null,
      language: dto.language ?? null,
    };

    return this.idempotency.executeOnce(
      {
        dataSource,
        actorId: userId,
        tenantScope: 'PLATFORM_SCOPED',
        endpoint: 'PATCH /api/v1/superadmin/profile',
        idempotencyKey,
        payload: normalizedPayload,
      },
      async () => {
        await this.unitOfWork.execute(dataSource, (session) =>
          this.writeRepo.updateProfile(session.manager, {
            userId,
            name: sanitizedName,
            phone: normalizedPhone,
            timezone: dto.timezone,
            language: dto.language,
            correlationId: requestId,
            ipAddress: ctx?.client.ipAddress ?? null,
          }),
        );

        const updatedRow = await this.readRepo.findProfileByUserId(userId);
        if (!updatedRow) {
          throw new SuperadminAccountProfileNotFoundException();
        }
        const wireData = SuperadminAccountProfileOverviewMapper.toWire(
          SuperadminAccountProfileOverviewMapper.toDomain(updatedRow),
        );

        return {
          statusCode: HttpStatus.OK,
          body: {
            success: true as const,
            message: SUPERADMIN_ACCOUNT_PROFILE_MESSAGES.PROFILE_UPDATED,
            data: wireData,
            requestId,
          },
        };
      },
    );
  }

  /** Queues an asynchronous full-data export via transactional outbox and returns 202 Accepted (Rule 103). */
  async requestFullDataExport(
    userId: string,
    idempotencyKey: string | undefined,
  ): Promise<SuperadminProfileCommandResult<null>> {
    const requestId = this.tenantContext.getRequestId();
    const ctx = getCurrentRequestContext();
    const dataSource = await this.masterDb.getDataSource();

    return this.idempotency.executeOnce(
      {
        dataSource,
        actorId: userId,
        tenantScope: 'PLATFORM_SCOPED',
        endpoint: 'POST /api/v1/superadmin/export-data',
        idempotencyKey,
        payload: { userId, action: 'FULL_DATA_EXPORT' },
      },
      async () => {
        await this.unitOfWork.execute(dataSource, (session) =>
          this.writeRepo.enqueueDataExportRequest(session.manager, {
            userId,
            correlationId: requestId,
            ipAddress: ctx?.client.ipAddress ?? null,
          }),
        );

        return {
          statusCode: HttpStatus.ACCEPTED,
          body: {
            success: true as const,
            message: SUPERADMIN_ACCOUNT_PROFILE_MESSAGES.EXPORT_STARTED,
            data: null,
            requestId,
          },
        };
      },
    );
  }
}
