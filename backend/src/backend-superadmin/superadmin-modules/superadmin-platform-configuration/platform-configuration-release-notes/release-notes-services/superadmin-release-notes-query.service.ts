// RESPONSIBILITY: CQRS read service composing release notes + read-only feature flags projection in parallel (Rule 75).
// FLOW: QueryController -> SuperadminReleaseNotesQueryService -> ReadRepo -> ReleaseNotesOverviewPayload.

import { Injectable } from '@nestjs/common';

import { SuperadminReleaseNotesMapper } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-mappers/superadmin-release-notes.mapper';
import { SuperadminReleaseNotesReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-repositories/superadmin-release-notes-read.repository';

import type { ReleaseNotesOverviewPayload } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-types/superadmin-release-notes.types';

/** Read service serving GET /api/v1/superadmin/release-notes. */
@Injectable()
export class SuperadminReleaseNotesQueryService {
  constructor(private readonly readRepo: SuperadminReleaseNotesReadRepository) {}

  /** Returns owned release notes and read-only global flags matching FE combined ListDataSchema. */
  async getOverview(): Promise<ReleaseNotesOverviewPayload> {
    const [noteModels, flags] = await Promise.all([
      this.readRepo.listNotes(),
      this.readRepo.listFlagsProjection(),
    ]);
    return {
      flags,
      notes: noteModels.map((item) => SuperadminReleaseNotesMapper.toWire(item)),
    };
  }
}
