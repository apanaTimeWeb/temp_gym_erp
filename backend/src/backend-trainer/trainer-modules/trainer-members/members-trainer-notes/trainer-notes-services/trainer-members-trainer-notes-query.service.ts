// RESPONSIBILITY: Coordinates assigned member selector reads for trainer notes page (Rules 0G, 56).
// FLOW: QueryController -> QueryService -> ReadRepository(TENANT_DB) -> Mapper -> SelectorWireData.

import { Injectable } from '@nestjs/common';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';

import { TrainerNotesTrainerNotFoundException } from '@/backend-trainer/trainer-modules/trainer-members/members-trainer-notes/trainer-notes-exceptions/trainer-members-trainer-notes.exceptions';
import { TrainerNotesMapper } from '@/backend-trainer/trainer-modules/trainer-members/members-trainer-notes/trainer-notes-mappers/trainer-members-trainer-notes.mapper';
import { TrainerNotesReadRepository } from '@/backend-trainer/trainer-modules/trainer-members/members-trainer-notes/trainer-notes-repositories/trainer-members-trainer-notes-read.repository';

import type { TrainerNotesSelectorWireData } from '@/backend-trainer/trainer-modules/trainer-members/members-trainer-notes/trainer-notes-types/trainer-members-trainer-notes.types';

/** Read-only service returning assigned member options for the notes selector dropdown. */
@Injectable()
export class TrainerNotesQueryService {
  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: TrainerNotesReadRepository,
  ) {}

  /** Returns active members assigned to caller inside verified JWT gym/branch scope. */
  async listMemberOptions(userId: string): Promise<TrainerNotesSelectorWireData> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getTenantScope().branchId ?? null;
    const staffId = await this.readRepo.findTrainerStaffId(gymId, userId);
    if (!staffId) {
      throw new TrainerNotesTrainerNotFoundException();
    }
    const rows = await this.readRepo.findAssignedMemberOptions(gymId, branchId, staffId);
    return { members: rows.map((row) => TrainerNotesMapper.toMemberOption(row)) };
  }
}
