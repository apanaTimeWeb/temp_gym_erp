// RESPONSIBILITY: Orchestrates idempotent affiliate commands, UnitOfWork writes, and masked wire serialization (Rules 8A.1, 35, 53, 103).
// FLOW: CommandController -> Orchestrator -> CryptoService / IdempotencyService / UnitOfWork -> Write/Payout repos -> Mapper.

import { HttpStatus, Injectable } from '@nestjs/common';

import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { normalizeEmail, sanitizePlainText } from '@/core/utils/sanitization.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import { SUPERADMIN_AFFILIATES_MESSAGES } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-constants/superadmin-affiliates-management.constants';
import { SuperadminAffiliateInvalidContentException } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-exceptions/superadmin-affiliates-management.exceptions';
import { SuperadminAffiliatesMapper } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-mappers/superadmin-affiliates-management.mapper';
import { SuperadminAffiliatesManagementPayoutRepository } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-repositories/superadmin-affiliates-management-payout.repository';
import { SuperadminAffiliatesManagementWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-repositories/superadmin-affiliates-management-write.repository';
import { SuperadminAffiliatesManagementCryptoService } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-services/superadmin-affiliates-management-crypto.service';

import type {
  SuperadminAffiliateCreateDto,
  SuperadminAffiliateUpdateDto,
} from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-dto/superadmin-affiliates-mutation.dto';
import type { SuperadminAffiliateStatusDto } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-dto/superadmin-affiliates-status.dto';
import type {
  AffiliateCommandResult,
  AffiliateWireItem,
  RawPlatformAffiliateRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-types/superadmin-affiliates-management.types';
import type { DataSource, EntityManager } from 'typeorm';

type StoredWireResponse<T> = Record<string, unknown> & {
  success: true;
  message: string;
  data: T;
  requestId: string;
};

interface IdemContext {
  actorId: string;
  endpoint: string;
  idempotencyKey: string | undefined;
  payload: Record<string, unknown>;
}

/** Command orchestrator owning idempotent affiliate mutations and atomic payouts. */
@Injectable()
export class SuperadminAffiliatesManagementOrchestratorService {
  constructor(
    private readonly masterDb: MasterDataSourceProvider,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly cryptoService: SuperadminAffiliatesManagementCryptoService,
    private readonly tenantContext: TenantContextService,
    private readonly writeRepo: SuperadminAffiliatesManagementWriteRepository,
    private readonly payoutRepo: SuperadminAffiliatesManagementPayoutRepository,
  ) {}

  /** Creates a new affiliate partner idempotently with encrypted payout details. */
  async createAffiliate(
    actorId: string,
    dto: SuperadminAffiliateCreateDto,
    idempotencyKey: string | undefined,
  ): Promise<AffiliateCommandResult<AffiliateWireItem>> {
    const sanitizedName = this.requireCleanName(dto.name);
    const normalizedEmail = normalizeEmail(dto.email);
    const payout = this.cryptoService.resolveEncryptedPayout(
      dto.payoutDetails,
      dto.bankDetails,
      true,
    );
    return this.runIdempotent<AffiliateWireItem>(
      {
        actorId,
        endpoint: 'POST /api/v1/superadmin/affiliates',
        idempotencyKey,
        payload: {
          name: sanitizedName,
          email: normalizedEmail,
          referralCode: dto.referralCode,
          currency: dto.currency ?? 'INR',
          commissionRate: dto.commissionRate ?? 10,
          payoutDigest: payout.digest,
        },
      },
      async (manager, requestId, ipAddress) => {
        const row = await this.writeRepo.createAffiliate(manager, {
          code: dto.referralCode,
          name: sanitizedName,
          email: normalizedEmail,
          currency: dto.currency ?? 'INR',
          commissionBps: Math.round((dto.commissionRate ?? 10) * 100),
          payoutDetailsEncrypted: payout.ciphertext ?? null,
          actorId,
          correlationId: requestId,
          ipAddress,
        });
        return this.wrap(
          HttpStatus.CREATED,
          SUPERADMIN_AFFILIATES_MESSAGES.CREATED,
          row,
          requestId,
        );
      },
    );
  }

  /** Partially updates an affiliate partner while preserving bank ciphertext on blank/masked inputs. */
  async updateAffiliate(
    actorId: string,
    id: string,
    dto: SuperadminAffiliateUpdateDto,
    idempotencyKey: string | undefined,
  ): Promise<AffiliateCommandResult<AffiliateWireItem>> {
    const sanitizedName = dto.name !== undefined ? this.requireCleanName(dto.name) : undefined;
    const normalizedEmail = dto.email !== undefined ? normalizeEmail(dto.email) : undefined;
    const payout = this.cryptoService.resolveEncryptedPayout(
      dto.payoutDetails,
      dto.bankDetails,
      false,
    );
    if (
      sanitizedName === undefined &&
      normalizedEmail === undefined &&
      dto.referralCode === undefined &&
      dto.currency === undefined &&
      dto.commissionRate === undefined &&
      payout.ciphertext === undefined
    ) {
      throw new SuperadminAffiliateInvalidContentException();
    }
    return this.runIdempotent<AffiliateWireItem>(
      {
        actorId,
        endpoint: `PATCH /api/v1/superadmin/affiliates/${id}`,
        idempotencyKey,
        payload: {
          id,
          ...(sanitizedName !== undefined ? { name: sanitizedName } : {}),
          ...(normalizedEmail !== undefined ? { email: normalizedEmail } : {}),
          ...(dto.referralCode !== undefined ? { referralCode: dto.referralCode } : {}),
          ...(dto.currency !== undefined ? { currency: dto.currency } : {}),
          ...(dto.commissionRate !== undefined ? { commissionRate: dto.commissionRate } : {}),
          payoutDigest: payout.digest,
        },
      },
      async (manager, requestId, ipAddress) => {
        const row = await this.writeRepo.updateAffiliate(manager, {
          id,
          code: dto.referralCode,
          name: sanitizedName,
          email: normalizedEmail,
          currency: dto.currency,
          commissionBps:
            dto.commissionRate !== undefined ? Math.round(dto.commissionRate * 100) : undefined,
          payoutDetailsEncrypted: payout.ciphertext,
          actorId,
          correlationId: requestId,
          ipAddress,
        });
        return this.wrap(HttpStatus.OK, SUPERADMIN_AFFILIATES_MESSAGES.UPDATED, row, requestId);
      },
    );
  }

  /** Toggles affiliate status between ACTIVE and INACTIVE idempotently. */
  async updateStatus(
    actorId: string,
    id: string,
    dto: SuperadminAffiliateStatusDto,
    idempotencyKey: string | undefined,
  ): Promise<AffiliateCommandResult<AffiliateWireItem>> {
    return this.runIdempotent<AffiliateWireItem>(
      {
        actorId,
        endpoint: `PATCH /api/v1/superadmin/affiliates/${id}/status`,
        idempotencyKey,
        payload: { id, status: dto.status },
      },
      async (manager, requestId, ipAddress) => {
        const row = await this.writeRepo.updateStatus(manager, {
          id,
          status: dto.status,
          actorId,
          correlationId: requestId,
          ipAddress,
        });
        return this.wrap(
          HttpStatus.OK,
          SUPERADMIN_AFFILIATES_MESSAGES.STATUS_UPDATED,
          row,
          requestId,
        );
      },
    );
  }

  /** Soft-deletes an affiliate partner idempotently and returns data=null. */
  async deleteAffiliate(
    actorId: string,
    id: string,
    idempotencyKey: string | undefined,
  ): Promise<AffiliateCommandResult<null>> {
    return this.runIdempotent<null>(
      {
        actorId,
        endpoint: `DELETE /api/v1/superadmin/affiliates/${id}`,
        idempotencyKey,
        payload: { id, action: 'delete' },
      },
      async (manager, requestId, ipAddress) => {
        await this.writeRepo.softDelete(manager, {
          id,
          actorId,
          correlationId: requestId,
          ipAddress,
        });
        return {
          statusCode: HttpStatus.OK,
          body: {
            success: true,
            message: SUPERADMIN_AFFILIATES_MESSAGES.DELETED,
            data: null,
            requestId,
          },
        };
      },
    );
  }

  /** Disburses pending affiliate commission atomically under SELECT FOR UPDATE lock. */
  async payCommission(
    actorId: string,
    id: string,
    idempotencyKey: string | undefined,
  ): Promise<AffiliateCommandResult<AffiliateWireItem>> {
    return this.runIdempotent<AffiliateWireItem>(
      {
        actorId,
        endpoint: `POST /api/v1/superadmin/affiliates/${id}/pay`,
        idempotencyKey,
        payload: { id, action: 'pay' },
      },
      async (manager, requestId, ipAddress) => {
        const res = await this.payoutRepo.payPendingCommission(manager, {
          id,
          actorId,
          correlationId: requestId,
          ipAddress,
        });
        return this.wrap(
          HttpStatus.OK,
          SUPERADMIN_AFFILIATES_MESSAGES.COMMISSION_PAID,
          res.row,
          requestId,
        );
      },
    );
  }

  private async runIdempotent<T>(
    ctx: IdemContext,
    work: (
      manager: EntityManager,
      requestId: string,
      ipAddress: string | null,
    ) => Promise<{ statusCode: number; body: StoredWireResponse<T> }>,
  ): Promise<AffiliateCommandResult<T>> {
    const requestId = this.tenantContext.getRequestId();
    const ipAddress = getCurrentRequestContext()?.client.ipAddress ?? null;
    const dataSource: DataSource = await this.masterDb.getDataSource();
    return this.idempotency.executeOnce<StoredWireResponse<T>>(
      {
        dataSource,
        actorId: ctx.actorId,
        tenantScope: 'PLATFORM_SCOPED',
        endpoint: ctx.endpoint,
        idempotencyKey: ctx.idempotencyKey,
        payload: ctx.payload,
      },
      () =>
        this.unitOfWork.execute(dataSource, (session) =>
          work(session.manager, requestId, ipAddress),
        ),
    );
  }

  private requireCleanName(rawName: string): string {
    const sanitized = sanitizePlainText(rawName);
    if (sanitized.length < 2) throw new SuperadminAffiliateInvalidContentException();
    return sanitized;
  }

  private wrap(
    statusCode: number,
    message: string,
    row: RawPlatformAffiliateRow,
    requestId: string,
  ): { statusCode: number; body: StoredWireResponse<AffiliateWireItem> } {
    const masked = this.cryptoService.decryptAndMask(row.payout_details_encrypted);
    const data = SuperadminAffiliatesMapper.toWire(
      SuperadminAffiliatesMapper.toDomain(row, masked),
    );
    return { statusCode, body: { success: true, message, data, requestId } };
  }
}
