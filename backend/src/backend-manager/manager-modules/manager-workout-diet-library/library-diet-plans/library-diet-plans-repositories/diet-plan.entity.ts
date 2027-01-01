// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.diet_plans (Rules 0G, 39A, 58, 95).
// FLOW: manager-workout-diet-library/library-diet-plans -> DietPlanEntity (single owner for TENANT_DB.diet_plans).

import { Column, Entity } from 'typeorm';

import { BaseTenantEntity } from '@/core/entities/base-tenant.entity';

/** Gym-level nutrition/diet plan template with macro targets, meals & deletion-request workflow flags. */
@Entity({ name: 'diet_plans' })
export class DietPlanEntity extends BaseTenantEntity {
  @Column({ name: 'title', type: 'varchar', length: 140, comment: 'Unique active diet plan name per gym.' })
  title!: string;

  @Column({ name: 'goal', type: 'varchar', length: 60, default: 'Maintenance', comment: 'Nutrition goal (e.g. Weight Loss, Muscle Gain).' })
  goal!: string;

  @Column({ name: 'calories_target', type: 'integer', nullable: true, comment: 'Optional daily calorie target (1..1000000 kcal).' })
  caloriesTarget!: number | null;

  @Column({ name: 'protein_g', type: 'integer', nullable: true, comment: 'Optional daily protein target in grams (0..1000000).' })
  proteinG!: number | null;

  @Column({ name: 'carbs_g', type: 'integer', nullable: true, comment: 'Optional daily carbohydrates target in grams (0..1000000).' })
  carbsG!: number | null;

  @Column({ name: 'fats_g', type: 'integer', nullable: true, comment: 'Optional daily fats target in grams (0..1000000).' })
  fatsG!: number | null;

  @Column({ name: 'description', type: 'varchar', length: 300, nullable: true, comment: 'Optional short description of the diet plan.' })
  description!: string | null;

  @Column({ name: 'is_active', type: 'boolean', default: true, comment: 'Whether the diet plan template is active.' })
  isActive!: boolean;

  @Column({ name: 'deletion_requested', type: 'boolean', default: false, comment: 'Flagged when a trainer requests manager approval to delete this plan.' })
  deletionRequested!: boolean;

  @Column({ name: 'deletion_reason', type: 'varchar', length: 500, nullable: true, comment: 'Optional reason supplied for a pending deletion request.' })
  deletionReason!: string | null;

  @Column({ name: 'plan_json', type: 'jsonb', default: () => "'{}'::jsonb", comment: 'Structured JSON snapshot storing meals array under plan_json.meals.' })
  planJson!: Record<string, unknown>;

  @Column({ name: 'created_by_id', type: 'uuid', nullable: true, comment: 'Actor user UUID who created the diet plan.' })
  createdById!: string | null;

  @Column({ name: 'created_by_name', type: 'varchar', length: 120, nullable: true, comment: 'Optional creator display label for deletion request views.' })
  createdByName!: string | null;

  @Column({ name: 'updated_by_id', type: 'uuid', nullable: true, comment: 'Actor user UUID who last updated the diet plan.' })
  updatedById!: string | null;
}
