// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.trainer_notes (Rules 0G, 39A, 58).
// FLOW: trainer-members/members-trainer-notes -> TrainerNoteEntity.

import { Column, Entity } from 'typeorm';

import { BaseBranchEntity } from '@/core/entities/base-branch.entity';

/** Trainer observation notes scoped to an assigned member. */
@Entity({ name: 'trainer_notes' })
export class TrainerNoteEntity extends BaseBranchEntity {
  @Column({ name: 'member_id', type: 'uuid' })
  memberId!: string;

  @Column({ name: 'trainer_staff_id', type: 'uuid' })
  trainerStaffId!: string;

  @Column({ name: 'note_text', type: 'text' })
  noteText!: string;
}
