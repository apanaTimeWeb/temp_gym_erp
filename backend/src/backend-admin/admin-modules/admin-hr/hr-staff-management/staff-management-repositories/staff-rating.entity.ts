// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.staff_ratings (Rules 0G, 39A, 58, 72).
// FLOW: admin-hr/hr-staff-management -> StaffRatingEntity (read by hr-performance-analytics under FCR-144).

import { Column, Entity } from 'typeorm';

import { BaseBranchEntity } from '@/core/entities/base-branch.entity';

/** Authoritative tenant staff review/rating row (score constrained 1..5 in PostgreSQL). */
@Entity({ name: 'staff_ratings' })
export class StaffRatingEntity extends BaseBranchEntity {
  @Column({ name: 'staff_id', type: 'uuid' })
  staffId!: string;

  @Column({ name: 'member_id', type: 'uuid', nullable: true })
  memberId!: string | null;

  @Column({ name: 'rating_score', type: 'smallint' })
  ratingScore!: number;

  @Column({ name: 'comment', type: 'varchar', length: 500, nullable: true })
  comment!: string | null;

  @Column({ name: 'rated_at', type: 'timestamptz', default: () => 'NOW()' })
  ratedAt!: Date;
}
