// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.member_progress_logs with encrypted notes (Rules 0G, 39A, 53, 58, 71).
// FLOW: trainer-coaching/coaching-individual-progress -> MemberProgressLogEntity.

import { Column, Entity } from 'typeorm';

import { BaseBranchEntity } from '@/core/entities/base-branch.entity';

/** Member fitness progress measurements with AES-256-GCM encrypted medical notes column (Rule 53). */
@Entity({ name: 'member_progress_logs' })
export class MemberProgressLogEntity extends BaseBranchEntity {
  @Column({ name: 'member_id', type: 'uuid' })
  memberId!: string;

  @Column({ name: 'trainer_staff_id', type: 'uuid' })
  trainerStaffId!: string;

  @Column({ name: 'recorded_date', type: 'date' })
  recordedDate!: string;

  @Column({ name: 'weight_grams', type: 'integer', nullable: true })
  weightGrams!: number | null;

  @Column({ name: 'body_fat_bps', type: 'integer', nullable: true })
  bodyFatBps!: number | null;

  @Column({ name: 'measurements_json', type: 'jsonb', default: () => "'{}'::jsonb" })
  measurementsJson!: Record<string, unknown>;

  @Column({ name: 'medical_notes_encrypted', type: 'text', nullable: true })
  medicalNotesEncrypted!: string | null;
}
