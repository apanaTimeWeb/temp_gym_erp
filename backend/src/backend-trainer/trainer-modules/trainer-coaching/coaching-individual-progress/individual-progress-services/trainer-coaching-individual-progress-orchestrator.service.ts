// RESPONSIBILITY: Transactional orchestrator for encrypted progress entry CRUD with SHA-256 idempotency redaction and outbox events (Rules 8A.1, 22, 30, 53, 103).
// FLOW: CommandController -> Orchestrator -> IdempotencyService.executeOnce -> UnitOfWork(TENANT_DB) -> AesEncryptionService -> WriteRepo.

import { HttpStatus, Injectable } from '@nestjs/common';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { AesEncryptionService } from '@/infrastructure/encryption/aes-encryption.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import {
  TRAINER_PROGRESS_ENDPOINTS,
  TRAINER_PROGRESS_EVENTS,
  TRAINER_PROGRESS_MESSAGES,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-constants/trainer-coaching-individual-progress.constants';
import {
  assertValidProgressDate,
  digestSensitiveNotes,
  gramsToKg,
  kgToGrams,
  percentToBps,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-domain/trainer-coaching-individual-progress.domain';
import {
  TrainerProgressEntryNotFoundException,
  TrainerProgressMemberNotAssignedException,
  TrainerProgressStaffMissingException,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-exceptions/trainer-coaching-individual-progress.exceptions';
import { mapProgressRowToWire } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-mappers/trainer-coaching-individual-progress.mapper';
import { TrainerProgressReadRepository } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-repositories/trainer-coaching-individual-progress-read.repository';
import { TrainerProgressWriteRepository } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-repositories/trainer-coaching-individual-progress-write.repository';

import type {
  CreateProgressEntryDto,
  UpdateProgressEntryDto,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-dto/trainer-coaching-individual-progress-write.dto';
import type {
  ProgressCommandEnvelope,
  ProgressCommandOutcome,
  ProgressEntryWireData,
  ProgressMeasurementsJson,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-types/trainer-coaching-individual-progress.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Coordinates idempotent TENANT_DB transactions for encrypted member progress entries. */
@Injectable()
export class TrainerProgressOrchestratorService {
  constructor(
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly tenantContext: TenantContextService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly encryption: AesEncryptionService,
    private readonly readRepo: TrainerProgressReadRepository,
    private readonly writeRepo: TrainerProgressWriteRepository,
  ) {}

  /** Creates a progress entry encrypting medical notes and redacting idempotency fingerprint. */
  async createEntry(actor: AuthenticatedActor, memberId: string, dto: CreateProgressEntryDto, idempotencyKey?: string): Promise<ProgressCommandOutcome<ProgressEntryWireData>> {
    const { gymId, branchId, requestId } = this.readScope();
    const dataSource = await this.tenantDbManager.getCurrentTenantDataSource();
    const redactedPayload = { memberId, ...dto, notes: digestSensitiveNotes(dto.notes) };
    return this.idempotency.executeOnce<ProgressCommandEnvelope<ProgressEntryWireData>>(
      { dataSource, actorId: actor.userId, tenantScope: gymId, endpoint: TRAINER_PROGRESS_ENDPOINTS.CREATE(memberId), idempotencyKey, payload: redactedPayload },
      async () => {
        assertValidProgressDate(dto.date);
        const staff = await this.readRepo.findTrainerStaffByUserId(gymId, actor.userId);
        if (!staff) throw new TrainerProgressStaffMissingException();
        const resolvedBranchId = branchId ?? staff.primary_branch_id;
        if (!resolvedBranchId) throw new TrainerProgressStaffMissingException();
        if (!(await this.readRepo.findAuthorizedMember(gymId, branchId, staff.id, memberId))) {
          throw new TrainerProgressMemberNotAssignedException();
        }
        const measurements: ProgressMeasurementsJson = {
          heightCm: dto.heightCm,
          ...(dto.muscleMassKg !== undefined ? { muscleMassKg: dto.muscleMassKg } : {}),
          ...(dto.chestCm !== undefined ? { chestCm: dto.chestCm } : {}),
          ...(dto.waistCm !== undefined ? { waistCm: dto.waistCm } : {}),
          ...(dto.hipCm !== undefined ? { hipCm: dto.hipCm } : {}),
          recordedBy: staff.full_name,
        };
        const encryptedNotes = dto.notes ? this.encryption.encrypt(dto.notes) : null;
        const row = await this.unitOfWork.execute(dataSource, async (session) => {
          const inserted = await this.writeRepo.insertEntry(session.manager, {
            gymId, branchId: resolvedBranchId, memberId, trainerStaffId: staff.id, recordedDate: dto.date,
            weightGrams: kgToGrams(dto.weightKg), bodyFatBps: percentToBps(dto.bodyFatPercent),
            measurementsJson: measurements, medicalNotesEncrypted: encryptedNotes,
          });
          await this.writeRepo.recordEventAndAudit(session.manager, {
            eventName: TRAINER_PROGRESS_EVENTS.CREATED, entryId: inserted.id, gymId, branchId: resolvedBranchId,
            actorId: actor.userId, correlationId: requestId, payload: { entryId: inserted.id, memberId, recordedDate: dto.date, hasNotes: Boolean(encryptedNotes) },
          });
          return inserted;
        });
        return {
          statusCode: HttpStatus.CREATED,
          body: { success: true, message: TRAINER_PROGRESS_MESSAGES.CREATED, data: mapProgressRowToWire(row, dto.notes ?? null), requestId },
        };
      },
    );
  }

  /** Updates an existing progress entry preserving omitted measurements and encrypted notes. */
  async updateEntry(actor: AuthenticatedActor, memberId: string, entryId: string, dto: UpdateProgressEntryDto, idempotencyKey?: string): Promise<ProgressCommandOutcome<ProgressEntryWireData>> {
    const { gymId, branchId, requestId } = this.readScope();
    const dataSource = await this.tenantDbManager.getCurrentTenantDataSource();
    const redactedPayload = { memberId, entryId, ...dto, notes: dto.notes !== undefined ? digestSensitiveNotes(dto.notes) : undefined };
    return this.idempotency.executeOnce<ProgressCommandEnvelope<ProgressEntryWireData>>(
      { dataSource, actorId: actor.userId, tenantScope: gymId, endpoint: TRAINER_PROGRESS_ENDPOINTS.UPDATE(memberId, entryId), idempotencyKey, payload: redactedPayload },
      async () => {
        const staff = await this.readRepo.findTrainerStaffByUserId(gymId, actor.userId);
        if (!staff) throw new TrainerProgressStaffMissingException();
        if (!(await this.readRepo.findAuthorizedMember(gymId, branchId, staff.id, memberId))) {
          throw new TrainerProgressMemberNotAssignedException();
        }
        const existing = await this.readRepo.findEntryById(gymId, memberId, entryId);
        if (!existing) throw new TrainerProgressEntryNotFoundException();
        const recordedDate = dto.date ?? (existing.recorded_date instanceof Date ? existing.recorded_date.toISOString().slice(0, 10) : String(existing.recorded_date).slice(0, 10));
        assertValidProgressDate(recordedDate);
        const curMeta = (existing.measurements_json && typeof existing.measurements_json === 'object' ? existing.measurements_json : {}) as ProgressMeasurementsJson;
        const measurements: ProgressMeasurementsJson = {
          ...curMeta,
          ...(dto.heightCm !== undefined ? { heightCm: dto.heightCm } : {}),
          ...(dto.muscleMassKg !== undefined ? { muscleMassKg: dto.muscleMassKg } : {}),
          ...(dto.chestCm !== undefined ? { chestCm: dto.chestCm } : {}),
          ...(dto.waistCm !== undefined ? { waistCm: dto.waistCm } : {}),
          ...(dto.hipCm !== undefined ? { hipCm: dto.hipCm } : {}),
        };
        const weightGrams = dto.weightKg !== undefined ? kgToGrams(dto.weightKg) : (existing.weight_grams ?? kgToGrams(gramsToKg(1)));
        const bodyFatBps = dto.bodyFatPercent !== undefined ? percentToBps(dto.bodyFatPercent) : existing.body_fat_bps;
        const encryptedNotes = dto.notes !== undefined ? (dto.notes ? this.encryption.encrypt(dto.notes) : null) : existing.medical_notes_encrypted;
        const row = await this.unitOfWork.execute(dataSource, async (session) => {
          const updated = await this.writeRepo.updateEntry(session.manager, {
            gymId, memberId, entryId, recordedDate, weightGrams, bodyFatBps, measurementsJson: measurements, medicalNotesEncrypted: encryptedNotes,
          });
          await this.writeRepo.recordEventAndAudit(session.manager, {
            eventName: TRAINER_PROGRESS_EVENTS.UPDATED, entryId, gymId, branchId,
            actorId: actor.userId, correlationId: requestId, payload: { entryId, memberId, recordedDate, hasNotes: Boolean(encryptedNotes) },
          });
          return updated;
        });
        const plainNotes = dto.notes !== undefined ? (dto.notes || null) : this.safeDecrypt(row.medical_notes_encrypted);
        return { statusCode: HttpStatus.OK, body: { success: true, message: TRAINER_PROGRESS_MESSAGES.UPDATED, data: mapProgressRowToWire(row, plainNotes), requestId } };
      },
    );
  }

  /** Soft-deletes a progress entry returning data: null matching FE Zod z.null(). */
  async deleteEntry(actor: AuthenticatedActor, memberId: string, entryId: string, idempotencyKey?: string): Promise<ProgressCommandOutcome<null>> {
    const { gymId, branchId, requestId } = this.readScope();
    const dataSource = await this.tenantDbManager.getCurrentTenantDataSource();
    return this.idempotency.executeOnce<ProgressCommandEnvelope<null>>(
      { dataSource, actorId: actor.userId, tenantScope: gymId, endpoint: TRAINER_PROGRESS_ENDPOINTS.DELETE(memberId, entryId), idempotencyKey, payload: { memberId, entryId } },
      async () => {
        const staff = await this.readRepo.findTrainerStaffByUserId(gymId, actor.userId);
        if (!staff) throw new TrainerProgressStaffMissingException();
        if (!(await this.readRepo.findAuthorizedMember(gymId, branchId, staff.id, memberId))) {
          throw new TrainerProgressMemberNotAssignedException();
        }
        await this.unitOfWork.execute(dataSource, async (session) => {
          await this.writeRepo.softDeleteEntry(session.manager, gymId, memberId, entryId);
          await this.writeRepo.recordEventAndAudit(session.manager, {
            eventName: TRAINER_PROGRESS_EVENTS.DELETED, entryId, gymId, branchId,
            actorId: actor.userId, correlationId: requestId, payload: { entryId, memberId, deleted: true },
          });
        });
        return { statusCode: HttpStatus.OK, body: { success: true, message: TRAINER_PROGRESS_MESSAGES.DELETED, data: null, requestId } };
      },
    );
  }

  private safeDecrypt(ciphertext: string | null): string | null {
    if (!ciphertext) return null;
    try { return this.encryption.decrypt(ciphertext); } catch { return null; }
  }

  private readScope(): { gymId: string; branchId: string | null; requestId: string } {
    return {
      gymId: this.tenantContext.getGymId(),
      branchId: this.tenantContext.getTenantScope().branchId ?? null,
      requestId: this.tenantContext.getRequestId(),
    };
  }
}
