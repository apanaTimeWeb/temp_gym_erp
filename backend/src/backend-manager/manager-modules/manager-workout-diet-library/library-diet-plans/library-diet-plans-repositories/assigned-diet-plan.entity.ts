// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.assigned_diet_plans (Rules 0G, 39A, 58, 71).
// FLOW: manager-workout-diet-library/library-diet-plans -> AssignedDietPlanEntity.

import { Column, Entity } from 'typeorm';

import { BaseTenantEntity } from '@/core/entities/base-tenant.entity';

/** Binds a diet_plan template to a member with calendar start/end dates. */
@Entity({ name: 'assigned_diet_plans' })
export class AssignedDietPlanEntity extends BaseTenantEntity {
  @Column({ name: 'member_id', type: 'uuid' })
  memberId!: string;

  @Column({ name: 'diet_plan_id', type: 'uuid' })
  dietPlanId!: string;

  @Column({ name: 'start_date', type: 'date' })
  startDate!: string;

  @Column({ name: 'end_date', type: 'date', nullable: true })
  endDate!: string | null;
}
