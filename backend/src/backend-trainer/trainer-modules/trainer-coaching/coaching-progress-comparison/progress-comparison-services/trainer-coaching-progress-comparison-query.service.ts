// RESPONSIBILITY: Read-only query service computing verified multi-member progress comparison snapshots (Rules 12, 56, 62).
// FLOW: QueryController -> QueryService -> ReadRepository -> buildComparisonSnapshot() -> ResponseInterceptor.

import { Injectable } from '@nestjs/common';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';

import {
  TRAINER_COMPARISON_BOUNDS,
  TRAINER_COMPARISON_MESSAGES,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-progress-comparison/progress-comparison-constants/trainer-coaching-progress-comparison.constants';
import {
  buildComparisonSnapshot,
  parseMemberIdList,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-progress-comparison/progress-comparison-domain/trainer-coaching-progress-comparison.domain';
import {
  TrainerComparisonInvalidMemberIdsException,
  TrainerComparisonMemberNotAssignedException,
  TrainerComparisonStaffMissingException,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-progress-comparison/progress-comparison-exceptions/trainer-coaching-progress-comparison.exceptions';
import { mapComparisonMemberToWire } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-progress-comparison/progress-comparison-mappers/trainer-coaching-progress-comparison.mapper';
import { TrainerComparisonReadRepository } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-progress-comparison/progress-comparison-repositories/trainer-coaching-progress-comparison-read.repository';

import type {
  ComparisonMemberSnapshotWireData,
  ComparisonMemberWireData,
  ComparisonSimpleResult,
  RawComparisonLogRow,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-progress-comparison/progress-comparison-types/trainer-coaching-progress-comparison.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only service serving side-by-side comparison snapshots without exposing medical notes. */
@Injectable()
export class TrainerComparisonQueryService {
  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: TrainerComparisonReadRepository,
  ) {}

  /** Lists assigned members eligible for comparison. */
  async listMembers(actor: AuthenticatedActor): Promise<ComparisonSimpleResult<ComparisonMemberWireData[]>> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getTenantScope().branchId ?? null;
    const staff = await this.readRepo.findTrainerStaffByUserId(gymId, actor.userId);
    if (!staff) throw new TrainerComparisonStaffMissingException();
    const rows = await this.readRepo.findAssignedMembers(gymId, branchId, staff.id);
    return { message: TRAINER_COMPARISON_MESSAGES.MEMBERS_LOADED, data: rows.map(mapComparisonMemberToWire) };
  }

  /** Builds side-by-side comparison snapshots verifying every requested memberId is trainer-assigned. */
  async getSnapshots(
    actor: AuthenticatedActor,
    rawMemberIds: string,
  ): Promise<ComparisonSimpleResult<ComparisonMemberSnapshotWireData[]>> {
    const memberIds = parseMemberIdList(rawMemberIds);
    if (memberIds.length < TRAINER_COMPARISON_BOUNDS.MIN_MEMBERS || memberIds.length > TRAINER_COMPARISON_BOUNDS.MAX_MEMBERS) {
      throw new TrainerComparisonInvalidMemberIdsException();
    }
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getTenantScope().branchId ?? null;
    const staff = await this.readRepo.findTrainerStaffByUserId(gymId, actor.userId);
    if (!staff) throw new TrainerComparisonStaffMissingException();
    const authorizedMembers = await this.readRepo.findAuthorizedMembersByIds(gymId, branchId, staff.id, memberIds);
    if (authorizedMembers.length !== memberIds.length) {
      throw new TrainerComparisonMemberNotAssignedException();
    }
    const nameMap = new Map(authorizedMembers.map((m) => [m.id, m.full_name]));
    const logs = await this.readRepo.findLogsForMembers(gymId, memberIds);
    const grouped = new Map<string, RawComparisonLogRow[]>();
    for (const row of logs) {
      const bucket = grouped.get(row.member_id) ?? [];
      bucket.push(row);
      grouped.set(row.member_id, bucket);
    }
    const snapshots = memberIds.map((id) =>
      buildComparisonSnapshot(id, nameMap.get(id) ?? 'Member', grouped.get(id) ?? []),
    );
    return { message: TRAINER_COMPARISON_MESSAGES.SNAPSHOTS_LOADED, data: snapshots };
  }
}
