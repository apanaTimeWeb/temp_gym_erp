// RESPONSIBILITY: Orchestrates gym directory queries, plans lookup, idempotent creation/email, lifecycle transitions, and soft-delete (Rules 8A.1, 8B, 39, 75, 103).
// FLOW: Controllers -> SuperadminGymsOrchestratorService -> LifecycleService / ReadRepo / IdempotencyService / UnitOfWork / WriteRepo.
// ARCHITECTURE-EXCEPTION: Rule 75 [cohesive gym directory + quota guard orchestrator within 1.5x cap] [2027-06-30]

import { createHash } from 'node:crypto';

import { BadRequestException, ConflictException, HttpStatus, Injectable, Logger, NotFoundException, Optional } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import {
  TenantDatabaseProvisionerService,
  type TenantProvisionResult,
} from '@/infrastructure/database/tenant-database-provisioner.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import { SUPERADMIN_GYMS_EVENTS } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-constants/superadmin-gyms-directory.constants';
import {
  SuperadminGymDuplicateException,
  SuperadminGymNotFoundException,
} from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-exceptions/superadmin-gyms-directory.exceptions';
import { SuperadminGymMapper } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-mappers/superadmin-gym.mapper';
import { SuperadminGymsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-repositories/superadmin-gyms-read.repository';
import { SuperadminGymsWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-repositories/superadmin-gyms-write.repository';
import { SuperadminGymsLifecycleService } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-services/superadmin-gyms-lifecycle.service';

import type { SuperadminGymCreateDto } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-dto/superadmin-gym-create.dto';
import type { SuperadminGymEmailOwnerDto } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-dto/superadmin-gym-email-owner.dto';
import type {
  SuperadminGymProvisionDto,
  SuperadminGymStatusDto,
  SuperadminGymUpdateDto,
} from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-dto/superadmin-gym-mutations.dto';
import type { SuperadminGymsListQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-dto/superadmin-gyms-list-query.dto';
import type {
  IdempotentGymCommandResult,
  SuperadminGymPlanOptionWire,
  SuperadminGymStatsPayload,
  SuperadminGymWireRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-types/superadmin-gyms-directory.types';
import type { PaginationMeta } from '@/core/types/pagination.types';

function isPgUniqueViolation(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { code?: unknown; driverError?: { code?: unknown } };
  return e.code === '23505' || e.driverError?.code === '23505';
}

/** Slim orchestrator delegating payload/state-machine builders to SuperadminGymsLifecycleService (Rule 75). */
@Injectable()
export class SuperadminGymsOrchestratorService {
  private readonly logger = new Logger(SuperadminGymsOrchestratorService.name);

  constructor(
    private readonly masterDb: MasterDataSourceProvider,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly tenantContext: TenantContextService,
    private readonly lifecycle: SuperadminGymsLifecycleService,
    private readonly readRepo: SuperadminGymsReadRepository,
    private readonly writeRepo: SuperadminGymsWriteRepository,
    @Optional() private readonly tenantDbManager?: TenantDataSourceManagerService,
    @Optional() private readonly tenantProvisioner?: TenantDatabaseProvisionerService,
  ) {}

  /** Physically creates the tenant PostgreSQL database (if missing) and executes all TENANT_RUNTIME_MIGRATIONS. */
  async provisionPhysicalDatabase(gymId: string): Promise<TenantProvisionResult> {
    if (!this.tenantProvisioner) {
      throw new BadRequestException('TenantDatabaseProvisionerService is not available.');
    }
    const masterDs = await this.masterDb.getDataSource();
    const rows = (await masterDs.query(
      `SELECT "id", "db_name" FROM "platform_gyms" WHERE "id" = $1::uuid AND "deleted_at" IS NULL LIMIT 1`,
      [gymId],
    )) as Array<{ id: string; db_name: string }>;
    const gym = rows[0];
    if (!gym) throw new SuperadminGymNotFoundException(gymId);
    const result = await this.tenantProvisioner.provisionDatabase(gym.db_name);
    await masterDs.query(
      `UPDATE "platform_gyms" SET "provisioning_status" = 'ACTIVE'::"platform_gyms_provisioning_status_enum", "updated_at" = now() WHERE "id" = $1::uuid`,
      [gym.id],
    );
    return result;
  }

  private async assertPlanQuotaFitsTenantUsage(
    masterDs: { query: (sql: string, params?: unknown[]) => Promise<unknown> },
    gym: { id: string; dbName: string; provisioningStatus: string },
    planIdentifier: string,
  ): Promise<void> {
    if (!this.tenantDbManager || !gym.dbName || gym.provisioningStatus === 'REQUESTED') return;
    const planRows = (await masterDs.query(
      `SELECT "member_limit", "max_staff", "branch_limit"
       FROM "platform_saas_plans"
       WHERE "deleted_at" IS NULL
         AND ("id"::text = $1 OR UPPER("code") = UPPER($1) OR UPPER("name") = UPPER($1))
       LIMIT 1`,
      [planIdentifier.trim()],
    )) as Array<{ member_limit?: number | null; max_staff?: number | null; branch_limit?: number | null }>;
    const plan = planRows[0];
    if (!plan) return;
    const tds = await this.tenantDbManager.getTenantDataSource(gym.dbName).catch((err: unknown) => {
      this.logger.warn(`Plan quota check tenant DB unreachable gymId=${gym.id} err=${err instanceof Error ? err.name : 'unknown'}`);
      return null;
    });
    if (!tds) {
      throw new ConflictException({
        message: 'Cannot verify current tenant usage because the gym database is temporarily unreachable.',
        error: ERROR_CATEGORIES.CONFLICT,
        errorCode: 'GYMS.PROVISIONING.DB_UNREACHABLE',
        statusCode: HttpStatus.CONFLICT,
      });
    }
    const counts = (await tds.query(
      `SELECT
         (SELECT COUNT(*)::int FROM "members" WHERE "gym_id" = $1::uuid AND "deleted_at" IS NULL) AS "members",
         (SELECT COUNT(*)::int FROM "staff" WHERE "gym_id" = $1::uuid AND "deleted_at" IS NULL) AS "staff",
         (SELECT COUNT(*)::int FROM "branches" WHERE "gym_id" = $1::uuid AND "deleted_at" IS NULL) AS "branches"`,
      [gym.id],
    )) as Array<{ members: number; staff: number; branches: number }>;
    const u = counts[0];
    if (!u) return;
    const exceeded: string[] = [];
    if (plan.member_limit && plan.member_limit > 0 && Number(u.members) > plan.member_limit) {
      exceeded.push(`members ${u.members}/${plan.member_limit}`);
    }
    if (plan.max_staff && plan.max_staff > 0 && Number(u.staff) > plan.max_staff) {
      exceeded.push(`staff ${u.staff}/${plan.max_staff}`);
    }
    if (plan.branch_limit && plan.branch_limit > 0 && Number(u.branches) > plan.branch_limit) {
      exceeded.push(`branches ${u.branches}/${plan.branch_limit}`);
    }
    if (exceeded.length > 0) {
      throw new ConflictException({
        message: `Target plan limits are below current usage (${exceeded.join(', ')}).`,
        error: ERROR_CATEGORIES.CONFLICT,
        errorCode: 'GYMS.PLAN.QUOTA_EXCEEDED',
        statusCode: HttpStatus.CONFLICT,
      });
    }
  }

  /** Returns paginated sanitized gym records and PaginationMeta. */
  async listGyms(
    query: SuperadminGymsListQueryDto,
  ): Promise<{ data: SuperadminGymWireRecord[]; meta: PaginationMeta }> {
    const result = await this.readRepo.listGyms(query);
    return {
      data: result.items.map((item) => SuperadminGymMapper.toWire(item)),
      meta: result.meta,
    };
  }

  /** Returns active SaaS plans for onboarding & edit dropdowns matching SuperadminGymsPlanOptionSchema. */
  async listPlans(): Promise<SuperadminGymPlanOptionWire[]> {
    return this.readRepo.listPlans();
  }

  /** Returns aggregate counts matching GymStatsSchema. */
  async getStats(): Promise<SuperadminGymStatsPayload> {
    return this.readRepo.getStats();
  }

  /** Fetches a single sanitized gym record or throws 404. */
  async getGymById(gymId: string): Promise<SuperadminGymWireRecord> {
    const gym = await this.readRepo.findActiveById(gymId);
    if (!gym) throw new SuperadminGymNotFoundException(gymId);
    return SuperadminGymMapper.toWire(gym);
  }

  /** Creates a gym tenant idempotently (race-safe 23505 -> 409) with encrypted Aadhaar and audit trail. */
  async createGym(
    dto: SuperadminGymCreateDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotentGymCommandResult<SuperadminGymWireRecord>> {
    const actor = this.tenantContext.requireActor();
    const requestId = this.tenantContext.getRequestId();
    const dataSource = await this.masterDb.getDataSource();
    const { slug, dbName } = this.lifecycle.deriveIdentifiers(dto.tenantSlug ?? dto.gymName);

    return this.idempotency.executeOnce(
      {
        dataSource,
        actorId: actor.userId,
        tenantScope: 'PLATFORM_SCOPED',
        endpoint: 'POST /api/v1/superadmin/gyms',
        idempotencyKey,
        payload: {
          ...dto,
          aadharNumber: dto.aadharNumber ? '[REDACTED]' : undefined,
          temporaryPassword: dto.temporaryPassword ? '[REDACTED]' : undefined,
        },
      },
      async () => {
        if (await this.readRepo.existsByUniqueIdentifiers(slug, dbName)) {
          throw new SuperadminGymDuplicateException(
            `Gym slug "${slug}" or database "${dbName}" already exists.`,
          );
        }
        const persistenceInput = this.lifecycle.buildCreateInput(dto, slug, dbName);
        const ownerPasswordHash = dto.temporaryPassword
          ? await this.lifecycle.hashTemporaryPassword(dto.temporaryPassword)
          : null;
        try {
          const created = await this.unitOfWork.execute(dataSource, async (session) => {
            const gym = await this.writeRepo.createGym(session.manager, persistenceInput);
            if (ownerPasswordHash) {
              await this.writeRepo.createOwnerAdminAccount(session.manager, {
                gymId: gym.id,
                email: persistenceInput.ownerEmail,
                fullName: persistenceInput.ownerName,
                passwordHash: ownerPasswordHash,
              });
            }
            const onboardingBilling = await this.writeRepo.provisionOnboardingSubscriptionAndInvoice(
              session.manager,
              {
                gymId: gym.id,
                planIdentifier: dto.planId ?? persistenceInput.planLabel,
                isTrial: persistenceInput.subscriptionState === 'TRIAL',
                trialEndsAt: persistenceInput.trialEndsAt,
                billingCycle: persistenceInput.billingCycle,
              },
            );
            await this.writeRepo.appendLifecycleEvent(session.manager, {
              gymId: gym.id,
              eventType: 'PROVISIONED',
              fromValue: null,
              toValue: gym.provisioningStatus,
              reason: 'Gym tenant registered',
              note: onboardingBilling.subscriptionId
                ? `sub=${onboardingBilling.subscriptionId};inv=${onboardingBilling.invoiceNumber ?? 'none'}`
                : 'sub=none',
              actorId: actor.userId,
              actorName: actor.role,
            });
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: SUPERADMIN_GYMS_EVENTS.CREATED,
              gymId: gym.id,
              actorId: actor.userId,
              actorRole: actor.role,
              correlationId: requestId,
              payload: {
                gymId: gym.id,
                code: gym.code,
                slug: gym.slug,
                dbName: gym.dbName,
                ownerAccountProvisioned: Boolean(ownerPasswordHash),
                subscriptionId: onboardingBilling.subscriptionId,
                invoiceNumber: onboardingBilling.invoiceNumber,
                provisioningStatus: gym.provisioningStatus,
              },
            });
            return gym;
          });
          await this.seedDefaultPrimaryBranchIfDbReady(created);
          return {
            statusCode: HttpStatus.CREATED,
            body: {
              success: true as const,
              message: 'Gym tenant created successfully.',
              data: SuperadminGymMapper.toWire(created),
              requestId,
            },
          };
        } catch (err) {
          if (isPgUniqueViolation(err)) {
            throw new SuperadminGymDuplicateException(
              `Gym slug "${slug}" or database "${dbName}" already exists.`,
            );
          }
          throw err;
        }
      },
    );
  }

  /** Updates mutable metadata fields and records an immutable lifecycle event + outbox entry. */
  async updateGym(gymId: string, dto: SuperadminGymUpdateDto): Promise<SuperadminGymWireRecord> {
    const actor = this.tenantContext.requireActor();
    const requestId = this.tenantContext.getRequestId();
    const existing = await this.readRepo.findActiveById(gymId);
    if (!existing) throw new SuperadminGymNotFoundException(gymId);

    const patch = this.lifecycle.buildUpdatePatch(dto);
    const hasPasswordReset = Boolean(dto.temporaryPassword?.trim());
    if (Object.keys(patch).length === 0 && !hasPasswordReset) {
      throw new BadRequestException({
        message: 'At least one mutable gym field must be provided.',
        error: 'VALIDATION_ERROR',
        errorCode: 'VALIDATION.DTO.FAILED',
        statusCode: HttpStatus.BAD_REQUEST,
      });
    }
    const dataSource = await this.masterDb.getDataSource();
    if (dto.planId !== undefined) {
      await this.assertPlanQuotaFitsTenantUsage(dataSource, existing, dto.planId);
    }
    const passwordHash = hasPasswordReset
      ? await this.lifecycle.hashTemporaryPassword(dto.temporaryPassword!.trim())
      : null;
    const updated = await this.unitOfWork.execute(dataSource, async (session) => {
      if (passwordHash) {
        const ownerUserId = await this.writeRepo.resetOwnerAdminPassword(
          session.manager,
          gymId,
          passwordHash,
        );
        if (!ownerUserId) {
          throw new NotFoundException({
            message: 'No active owner ADMIN account exists for this gym to reset the password.',
            error: 'NOT_FOUND',
            errorCode: 'GYMS.OWNER_USER.NOT_FOUND',
            statusCode: HttpStatus.NOT_FOUND,
          });
        }
      }
      if (dto.planExpiresAt !== undefined) {
        await this.writeRepo.updateActiveSubscriptionExpiry(
          session.manager,
          gymId,
          new Date(dto.planExpiresAt),
        );
      }
      const row =
        Object.keys(patch).length > 0
          ? await this.writeRepo.updateGymFields(session.manager, gymId, patch)
          : existing;
      if (!row) throw new SuperadminGymNotFoundException(gymId);
      const changedFields = [
        ...Object.keys(patch),
        ...(passwordHash ? ['ownerPasswordReset'] : []),
      ];
      await this.writeRepo.appendLifecycleEvent(session.manager, {
        gymId,
        eventType: 'DETAILS_UPDATED',
        fromValue: existing.gymName,
        toValue: row.gymName,
        reason: null,
        note: passwordHash ? 'ownerPasswordReset=true' : null,
        actorId: actor.userId,
        actorName: actor.role,
      });
      await this.writeRepo.recordEventAndAudit(session.manager, {
        eventName: SUPERADMIN_GYMS_EVENTS.UPDATED,
        gymId,
        actorId: actor.userId,
        actorRole: actor.role,
        correlationId: requestId,
        payload: { gymId, fields: changedFields },
      });
      return row;
    });
    return SuperadminGymMapper.toWire(updated);
  }

  /** Mutates explicit accessStatus / subscriptionState / combined status axes with lifecycle trail. */
  async updateStatus(gymId: string, dto: SuperadminGymStatusDto): Promise<SuperadminGymWireRecord> {
    const actor = this.tenantContext.requireActor();
    const requestId = this.tenantContext.getRequestId();
    const existing = await this.readRepo.findActiveById(gymId);
    if (!existing) throw new SuperadminGymNotFoundException(gymId);

    const dataSource = await this.masterDb.getDataSource();
    const updated = await this.unitOfWork.execute(dataSource, (session) =>
      this.lifecycle.applyStatusChange(session.manager, existing, dto, actor, requestId),
    );
    return SuperadminGymMapper.toWire(updated);
  }

  /** Queues a gym owner email request idempotently via durable outbox (Rule 113 — never fakes SMTP send). */
  async emailGymOwner(
    gymId: string,
    dto: SuperadminGymEmailOwnerDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotentGymCommandResult<Record<string, never>>> {
    const actor = this.tenantContext.requireActor();
    const requestId = this.tenantContext.getRequestId();
    const dataSource = await this.masterDb.getDataSource();
    const contentDigest = createHash('sha256')
      .update(`${dto.subject}\u0000${dto.message}`, 'utf8')
      .digest('hex');
    return this.idempotency.executeOnce(
      {
        dataSource,
        actorId: actor.userId,
        tenantScope: 'PLATFORM_SCOPED',
        endpoint: `POST /api/v1/superadmin/gyms/${gymId}/email`,
        idempotencyKey,
        payload: {
          gymId,
          subjectLength: dto.subject.length,
          messageLength: dto.message.length,
          contentDigest,
        },
      },
      async () => {
        const existing = await this.readRepo.findActiveById(gymId);
        if (!existing) throw new SuperadminGymNotFoundException(gymId);
        await this.unitOfWork.execute(dataSource, (session) =>
          this.lifecycle.queueOwnerEmail(session.manager, existing, dto, actor, requestId),
        );
        return {
          statusCode: HttpStatus.OK,
          body: {
            success: true as const,
            message: 'Owner email request queued for delivery.',
            data: {},
            requestId,
          },
        };
      },
    );
  }

  /** Executes validated Rule 39 tenant database provisioning state transition with physical DB honesty check for ACTIVE. */
  async transitionProvisioning(dto: SuperadminGymProvisionDto): Promise<SuperadminGymWireRecord> {
    const actor = this.tenantContext.requireActor();
    const requestId = this.tenantContext.getRequestId();
    const existing = await this.readRepo.findActiveById(dto.gymId);
    if (!existing) throw new SuperadminGymNotFoundException(dto.gymId);

    if (dto.targetStatus === 'ACTIVE' && this.tenantDbManager) {
      const dbReady = await this.verifyTenantDbReady(existing.dbName);
      if (!dbReady) {
        throw new ConflictException({
          message: `Cannot mark gym ACTIVE: tenant database "${existing.dbName}" is unreachable or unmigrated.`,
          error: ERROR_CATEGORIES.CONFLICT,
          errorCode: 'GYMS.PROVISIONING.DB_UNREACHABLE',
          statusCode: HttpStatus.CONFLICT,
        });
      }
      await this.seedDefaultPrimaryBranchIfDbReady(existing);
    }

    const dataSource = await this.masterDb.getDataSource();
    const updated = await this.unitOfWork.execute(dataSource, (session) =>
      this.lifecycle.applyProvisionTransition(session.manager, existing, dto, actor, requestId),
    );
    return SuperadminGymMapper.toWire(updated);
  }

  private async verifyTenantDbReady(dbName: string): Promise<boolean> {
    if (!this.tenantDbManager || !dbName) return false;
    const tds = await this.tenantDbManager.getTenantDataSource(dbName).catch((err: unknown) => {
      this.logger.warn(`Tenant DB readiness check failed db=${dbName} err=${err instanceof Error ? err.name : 'unknown'}`);
      return null;
    });
    if (!tds) return false;
    const rows = (await tds
      .query(`SELECT to_regclass('public.branches') AS "tbl"`)
      .catch((err: unknown) => {
        this.logger.warn(`Tenant DB branches table check failed db=${dbName} err=${err instanceof Error ? err.name : 'unknown'}`);
        return [];
      })) as Array<{ tbl: string | null }>;
    return Boolean(rows[0]?.tbl);
  }

  private async seedDefaultPrimaryBranchIfDbReady(gym: {
    id: string;
    code: string;
    gymName: string;
    dbName: string;
    city?: string | null;
    state?: string | null;
    timezone: string;
    currency: string;
  }): Promise<boolean> {
    if (!(await this.verifyTenantDbReady(gym.dbName)) || !this.tenantDbManager) return false;
    const tds = await this.tenantDbManager.getTenantDataSource(gym.dbName);
    const existing = (await tds.query(
      `SELECT COUNT(*)::int AS "c" FROM "branches" WHERE "gym_id" = $1::uuid AND "deleted_at" IS NULL`,
      [gym.id],
    )) as Array<{ c: number }>;
    if (Number(existing[0]?.c ?? 0) > 0) return false;
    const code = `HQ-${gym.code.replace(/[^A-Z0-9]/gi, '').slice(-8).toUpperCase() || 'MAIN'}`;
    await tds.query(
      `INSERT INTO "branches" ("gym_id", "code", "name", "city", "state", "is_primary", "is_active", "timezone", "currency")
       VALUES ($1::uuid, $2, $3, $4, $5, true, true, $6, $7)
       ON CONFLICT DO NOTHING`,
      [gym.id, code, `${gym.gymName} - HQ`.slice(0, 120), gym.city ?? null, gym.state ?? null, gym.timezone || 'Asia/Kolkata', gym.currency || 'INR'],
    );
    return true;
  }

  /** Soft-deletes a gym tenant record and appends immutable DELETED lifecycle event. */
  async deleteGym(gymId: string): Promise<Record<string, never>> {
    const actor = this.tenantContext.requireActor();
    const requestId = this.tenantContext.getRequestId();
    const existing = await this.readRepo.findActiveById(gymId);
    if (!existing) throw new SuperadminGymNotFoundException(gymId);

    const dataSource = await this.masterDb.getDataSource();
    await this.unitOfWork.execute(dataSource, async (session) => {
      const deleted = await this.writeRepo.softDeleteGym(session.manager, gymId);
      if (!deleted) throw new SuperadminGymNotFoundException(gymId);
      await this.writeRepo.appendLifecycleEvent(session.manager, {
        gymId,
        eventType: 'DELETED',
        fromValue: existing.accessStatus,
        toValue: 'SOFT_DELETED',
        reason: 'Deleted by SUPERADMIN',
        note: null,
        actorId: actor.userId,
        actorName: actor.role,
      });
      await this.writeRepo.recordEventAndAudit(session.manager, {
        eventName: SUPERADMIN_GYMS_EVENTS.DELETED,
        gymId,
        actorId: actor.userId,
        actorRole: actor.role,
        correlationId: requestId,
        payload: { gymId, code: existing.code },
      });
    });
    return {};
  }
}
