// RESPONSIBILITY: Repeat-safe MASTER_DB seed helper for platform_usage_meters verification scripts (Rule 97).
// FLOW: PG verify script -> seedUsageMeterFixture() -> idempotent UPSERT matching UQ_plat_usage_gym_key_date.

import type { EntityManager } from 'typeorm';

export interface UsageMeterSeedInput {
  readonly gymId: string;
  readonly metricKey: string;
  readonly metricValue: string | number;
  readonly periodDate: string;
}

/** Upserts a single MASTER_DB platform_usage_meters row safely across repeated runs. */
export async function seedUsageMeterFixture(
  manager: EntityManager,
  input: UsageMeterSeedInput,
): Promise<void> {
  await manager.query(
    `INSERT INTO "platform_usage_meters" ("gym_id", "metric_key", "metric_value", "period_date")
     VALUES ($1::uuid, $2, $3::bigint, $4::date)
     ON CONFLICT ("gym_id", "metric_key", "period_date") WHERE "deleted_at" IS NULL
     DO UPDATE SET "metric_value" = EXCLUDED."metric_value", "updated_at" = now()`,
    [input.gymId, input.metricKey, String(input.metricValue), input.periodDate],
  );
}
