// RESPONSIBILITY: Owns CRUD operations for TENANT_DB.equipment scoped to authenticated gym (Rules 0G, 39A, 41, 103).
// FLOW: AdminGymsBranchesDirectory Query/Command controllers -> EquipmentService -> TENANT_DB.equipment.

import { BadRequestException, HttpStatus, Injectable, NotFoundException } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';
import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService, type IdempotencyResult } from '@/infrastructure/redis/idempotency.service';

import type {
  CreateEquipmentDto,
  UpdateEquipmentDto,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-dto/admin-gyms-branches-directory-equipment.dto';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export interface EquipmentWire {
  readonly id: string;
  readonly branchId: string;
  readonly branchName: string | null;
  readonly name: string;
  readonly assetCode: string | null;
  readonly category: string;
  readonly quantity: number;
  readonly status: string;
  readonly createdAt: string;
}

function mapRow(r: Record<string, unknown>): EquipmentWire {
  return {
    id: String(r.id),
    branchId: String(r.branch_id),
    branchName: r.branch_name ? String(r.branch_name) : null,
    name: String(r.name ?? ''),
    assetCode: r.asset_code ? String(r.asset_code) : null,
    category: String(r.category ?? 'GENERAL'),
    quantity: Math.max(0, Math.trunc(Number(r.quantity ?? 1))),
    status: String(r.status ?? 'ACTIVE'),
    createdAt: r.created_at instanceof Date ? r.created_at.toISOString() : String(r.created_at ?? ''),
  };
}

/** Provides gym-scoped equipment inventory CRUD with audit logs and Rule 103 idempotency. */
@Injectable()
export class AdminGymsBranchesDirectoryEquipmentService {
  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
  ) {}

  async listEquipment(branchId?: string): Promise<EquipmentWire[]> {
    const gymId = this.tenantContext.getGymId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const brParam = branchId && UUID_RE.test(branchId) ? branchId : null;
    const rows = extractReturningRows<Record<string, unknown>>(
      await ds.query(
        `SELECT e."id", e."branch_id", b."name" AS "branch_name", e."name", e."asset_code",
                e."category", e."quantity", e."status"::text AS "status", e."created_at"
         FROM "equipment" e
         LEFT JOIN "branches" b ON b."id" = e."branch_id" AND b."gym_id" = e."gym_id"
         WHERE e."gym_id" = $1::uuid AND e."deleted_at" IS NULL
           AND ($2::uuid IS NULL OR e."branch_id" = $2::uuid)
         ORDER BY e."created_at" DESC`,
        [gymId, brParam],
      ),
    );
    return rows.map(mapRow);
  }

  async createEquipment(
    actor: AuthenticatedActor,
    dto: CreateEquipmentDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<{ success: true; message: string; data: EquipmentWire; requestId: string }>> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: `GYM:${gymId}`, endpoint: 'POST /api/v1/admin/branches/equipment', idempotencyKey, payload: dto },
      async () => {
        const data = await this.unitOfWork.execute(ds, async (session) => {
          const br = extractReturningRows<{ id: string; name: string }>(
            await session.manager.query(
              `SELECT "id", "name" FROM "branches" WHERE "gym_id" = $1::uuid AND "id" = $2::uuid AND "deleted_at" IS NULL LIMIT 1`,
              [gymId, dto.branchId],
            ),
          )[0];
          if (!br) {
            throw new NotFoundException({ message: 'Branch not found.', error: ERROR_CATEGORIES.NOT_FOUND, errorCode: 'EQUIPMENT.BRANCH.NOT_FOUND', statusCode: HttpStatus.NOT_FOUND });
          }
          const ins = extractReturningRows<Record<string, unknown>>(
            await session.manager.query(
              `INSERT INTO "equipment" ("gym_id", "branch_id", "name", "asset_code", "category", "quantity", "status", "created_at", "updated_at")
               VALUES ($1::uuid, $2::uuid, $3, $4, $5, $6::int, $7::"equipment_status_enum", now(), now())
               RETURNING "id", "branch_id", "name", "asset_code", "category", "quantity", "status"::text AS "status", "created_at"`,
              [gymId, dto.branchId, dto.name, dto.assetCode ?? null, dto.category ?? 'GENERAL', dto.quantity ?? 1, dto.status ?? 'ACTIVE'],
            ),
          )[0];
          if (!ins) throw new BadRequestException('Failed to create equipment.');
          await session.manager.getRepository(AuditLogEntity).insert({
            gymId, branchId: dto.branchId, actorId: actor.userId, actorRole: actor.role,
            action: 'EQUIPMENT.ASSET.CREATED', entityType: 'equipment', entityId: String(ins.id),
            oldValue: null,
            newValue: { name: dto.name, quantity: dto.quantity ?? 1, status: dto.status ?? 'ACTIVE' } as QueryDeepPartialEntity<Record<string, unknown>>,
            correlationId: requestId, ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
          });
          return mapRow({ ...ins, branch_name: br.name });
        });
        return { statusCode: HttpStatus.CREATED, body: { success: true, message: 'Equipment added successfully.', data, requestId } };
      },
    );
  }

  async updateEquipment(
    actor: AuthenticatedActor,
    id: string,
    dto: UpdateEquipmentDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<{ success: true; message: string; data: EquipmentWire; requestId: string }>> {
    if (!UUID_RE.test(id)) {
      throw new BadRequestException({ message: 'Invalid equipment ID.', error: ERROR_CATEGORIES.VALIDATION_ERROR, errorCode: 'EQUIPMENT.ASSET.INVALID_ID', statusCode: HttpStatus.BAD_REQUEST });
    }
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: `GYM:${gymId}`, endpoint: `PATCH /api/v1/admin/branches/equipment/${id}`, idempotencyKey, payload: { id, ...dto } },
      async () => {
        const data = await this.unitOfWork.execute(ds, async (session) => {
          const rows = extractReturningRows<Record<string, unknown>>(
            await session.manager.query(
              `UPDATE "equipment"
               SET "name" = COALESCE($3, "name"),
                   "asset_code" = CASE WHEN $4::boolean THEN $5 ELSE "asset_code" END,
                   "category" = COALESCE($6, "category"),
                   "quantity" = COALESCE($7::int, "quantity"),
                   "status" = COALESCE($8::"equipment_status_enum", "status"),
                   "updated_at" = now()
               WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "deleted_at" IS NULL
               RETURNING "id", "branch_id", "name", "asset_code", "category", "quantity", "status"::text AS "status", "created_at"`,
              [id, gymId, dto.name ?? null, dto.assetCode !== undefined, dto.assetCode ?? null, dto.category ?? null, dto.quantity ?? null, dto.status ?? null],
            ),
          );
          const updated = rows[0];
          if (!updated) {
            throw new NotFoundException({ message: 'Equipment not found.', error: ERROR_CATEGORIES.NOT_FOUND, errorCode: 'EQUIPMENT.ASSET.NOT_FOUND', statusCode: HttpStatus.NOT_FOUND });
          }
          await session.manager.getRepository(AuditLogEntity).insert({
            gymId, branchId: String(updated.branch_id), actorId: actor.userId, actorRole: actor.role,
            action: 'EQUIPMENT.ASSET.UPDATED', entityType: 'equipment', entityId: id,
            oldValue: null,
            newValue: {
              name: updated.name,
              quantity: updated.quantity,
              status: updated.status,
            } as QueryDeepPartialEntity<Record<string, unknown>>,
            correlationId: requestId, ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
          });
          const brRows = extractReturningRows<{ name: string }>(
            await session.manager.query(
              `SELECT "name" FROM "branches" WHERE "id" = $1::uuid AND "gym_id" = $2::uuid LIMIT 1`,
              [updated.branch_id, gymId],
            ),
          );
          return mapRow({ ...updated, branch_name: brRows[0]?.name ?? null });
        });
        return { statusCode: HttpStatus.OK, body: { success: true, message: 'Equipment updated successfully.', data, requestId } };
      },
    );
  }

  async deleteEquipment(
    actor: AuthenticatedActor,
    id: string,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<{ success: true; message: string; data: { id: string }; requestId: string }>> {
    if (!UUID_RE.test(id)) {
      throw new BadRequestException({ message: 'Invalid equipment ID.', error: ERROR_CATEGORIES.VALIDATION_ERROR, errorCode: 'EQUIPMENT.ASSET.INVALID_ID', statusCode: HttpStatus.BAD_REQUEST });
    }
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: `GYM:${gymId}`, endpoint: `DELETE /api/v1/admin/branches/equipment/${id}`, idempotencyKey, payload: { id } },
      async () => {
        await this.unitOfWork.execute(ds, async (session) => {
          const res = extractReturningRows<{ id: string; branch_id: string }>(
            await session.manager.query(
              `UPDATE "equipment" SET "deleted_at" = now(), "updated_at" = now()
               WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "deleted_at" IS NULL
               RETURNING "id", "branch_id"`,
              [id, gymId],
            ),
          );
          const deleted = res[0];
          if (!deleted) {
            throw new NotFoundException({ message: 'Equipment not found.', error: ERROR_CATEGORIES.NOT_FOUND, errorCode: 'EQUIPMENT.ASSET.NOT_FOUND', statusCode: HttpStatus.NOT_FOUND });
          }
          await session.manager.getRepository(AuditLogEntity).insert({
            gymId, branchId: deleted.branch_id, actorId: actor.userId, actorRole: actor.role,
            action: 'EQUIPMENT.ASSET.DELETED', entityType: 'equipment', entityId: id,
            oldValue: { deleted: false } as QueryDeepPartialEntity<Record<string, unknown>>,
            newValue: { deleted: true } as QueryDeepPartialEntity<Record<string, unknown>>,
            correlationId: requestId, ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
          });
        });
        return { statusCode: HttpStatus.OK, body: { success: true, message: 'Equipment deleted.', data: { id }, requestId } };
      },
    );
  }
}
