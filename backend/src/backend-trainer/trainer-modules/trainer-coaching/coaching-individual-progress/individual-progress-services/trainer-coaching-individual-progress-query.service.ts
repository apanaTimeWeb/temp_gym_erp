// RESPONSIBILITY: Read-only query service decrypting medical notes safely for assigned members' progress history and summary (Rules 12, 53, 56, 62).
// FLOW: QueryController -> QueryService -> ReadRepository -> AesEncryptionService.decrypt -> Mapper.

import { Injectable } from '@nestjs/common';

import { buildPaginationMeta } from '@/core/utils/pagination.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { AesEncryptionService } from '@/infrastructure/encryption/aes-encryption.service';

import { TRAINER_PROGRESS_MESSAGES } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-constants/trainer-coaching-individual-progress.constants';
import { roundDelta } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-domain/trainer-coaching-individual-progress.domain';
import {
  TrainerProgressMemberNotAssignedException,
  TrainerProgressStaffMissingException,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-exceptions/trainer-coaching-individual-progress.exceptions';
import {
  mapProgressMemberToWire,
  mapProgressRowToWire,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-mappers/trainer-coaching-individual-progress.mapper';
import { TrainerProgressReadRepository } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-repositories/trainer-coaching-individual-progress-read.repository';

import type { ProgressEntriesQueryDto } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-dto/trainer-coaching-individual-progress-query.dto';
import type {
  ProgressMemberBasicWireData,
  ProgressPaginatedResult,
  ProgressSimpleResult,
  ProgressSummaryWireData,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-types/trainer-coaching-individual-progress.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only query service for individual member progress tracking. */
@Injectable()
export class TrainerProgressQueryService {
  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly encryption: AesEncryptionService,
    private readonly readRepo: TrainerProgressReadRepository,
  ) {}

  /** Lists members assigned to authenticated trainer. */
  async listMembers(actor: AuthenticatedActor): Promise<ProgressSimpleResult<ProgressMemberBasicWireData[]>> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getTenantScope().branchId ?? null;
    const staff = await this.readRepo.findTrainerStaffByUserId(gymId, actor.userId);
    if (!staff) throw new TrainerProgressStaffMissingException();
    const rows = await this.readRepo.findAssignedMembers(gymId, branchId, staff.id);
    return { message: TRAINER_PROGRESS_MESSAGES.MEMBERS_LOADED, data: rows.map(mapProgressMemberToWire) };
  }

  /** Queries paginated progress entries strictly for an assigned member. */
  async listEntries(
    actor: AuthenticatedActor,
    memberId: string,
    query: ProgressEntriesQueryDto,
  ): Promise<ProgressPaginatedResult> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getTenantScope().branchId ?? null;
    const staff = await this.readRepo.findTrainerStaffByUserId(gymId, actor.userId);
    if (!staff) throw new TrainerProgressStaffMissingException();
    const member = await this.readRepo.findAuthorizedMember(gymId, branchId, staff.id, memberId);
    if (!member) throw new TrainerProgressMemberNotAssignedException();
    const { rows, total } = await this.readRepo.findEntriesForMember(
      gymId,
      memberId,
      query.page,
      query.limit,
      query.sortBy,
      query.sortDirection,
    );
    const entries = rows.map((row) => mapProgressRowToWire(row, this.safeDecrypt(row.medical_notes_encrypted)));
    return {
      message: TRAINER_PROGRESS_MESSAGES.ENTRIES_LOADED,
      data: { entries, total, page: query.page, limit: query.limit },
      meta: buildPaginationMeta(total, query.page, query.limit),
    };
  }

  /** Computes progress summary deltas from earliest and latest real entries. */
  async getSummary(
    actor: AuthenticatedActor,
    memberId: string,
  ): Promise<ProgressSimpleResult<ProgressSummaryWireData>> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getTenantScope().branchId ?? null;
    const staff = await this.readRepo.findTrainerStaffByUserId(gymId, actor.userId);
    if (!staff) throw new TrainerProgressStaffMissingException();
    const member = await this.readRepo.findAuthorizedMember(gymId, branchId, staff.id, memberId);
    if (!member) throw new TrainerProgressMemberNotAssignedException();
    const { total, first, latest } = await this.readRepo.findSummaryRows(gymId, memberId);
    const firstEntry = first ? mapProgressRowToWire(first, this.safeDecrypt(first.medical_notes_encrypted)) : null;
    const latestEntry = latest ? mapProgressRowToWire(latest, this.safeDecrypt(latest.medical_notes_encrypted)) : null;
    return {
      message: TRAINER_PROGRESS_MESSAGES.SUMMARY_LOADED,
      data: {
        memberId: member.id,
        memberName: member.full_name,
        totalEntries: total,
        firstEntry,
        latestEntry,
        weightChangeKg: firstEntry && latestEntry ? roundDelta(latestEntry.weightKg, firstEntry.weightKg) : 0,
        bmiChange: firstEntry && latestEntry ? roundDelta(latestEntry.bmi, firstEntry.bmi) : 0,
      },
    };
  }

  private safeDecrypt(ciphertext: string | null): string | null {
    if (!ciphertext) return null;
    try {
      return this.encryption.decrypt(ciphertext);
    } catch {
      return null;
    }
  }
}
