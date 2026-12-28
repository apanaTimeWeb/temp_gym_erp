// RESPONSIBILITY: Pure Tier-3 aggregator module for trainer-members domain (Rule 0A.2 Domain Quarantine).
// FLOW: BackendTrainerModule imports TrainerMembersModule -> mounts MembersTrainerNotesModule BEFORE MembersDirectoryAndProfileModule (static notes-members precedes :id).

import { Module } from '@nestjs/common';

import { MembersDirectoryAndProfileModule } from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/members-directory-and-profile.module';
import { MembersTrainerNotesModule } from '@/backend-trainer/trainer-modules/trainer-members/members-trainer-notes/members-trainer-notes.module';

/** Pure domain aggregator for trainer-members (zero controllers/services/repositories in root). */
@Module({
  imports: [MembersTrainerNotesModule, MembersDirectoryAndProfileModule],
  exports: [MembersTrainerNotesModule, MembersDirectoryAndProfileModule],
})
export class TrainerMembersModule {}
