// RESPONSIBILITY: Repeat-safe disposable PG seed helper for gym_health_alerts verification (Rules 24, 39A).
// FLOW: Disposable PG verification script -> seedHealthAlertFixture() -> idempotent INSERT ON CONFLICT DO NOTHING.

import {
  GymHealthAlertSeverity,
  GymHealthAlertStatus,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-health-alerts-monitoring/health-alerts-monitoring-repositories/gym-health-alert.entity';

import type { EntityManager } from 'typeorm';

export interface HealthAlertSeedInput {
  readonly id: string;
  readonly gymId: string;
  readonly branchId: string;
  readonly alertType?: string;
  readonly title: string;
  readonly message: string;
  readonly metricLabel?: string;
  readonly thresholdLabel?: string;
  readonly actionKey?: string;
  readonly severity?: GymHealthAlertSeverity;
  readonly status?: GymHealthAlertStatus;
  readonly resolvedAt?: Date | null;
}

/** Inserts a deterministic health alert row idempotently (safe to call twice). */
export async function seedHealthAlertFixture(
  manager: EntityManager,
  input: HealthAlertSeedInput,
): Promise<void> {
  const status = input.status ?? GymHealthAlertStatus.OPEN;
  const resolvedAt = status === GymHealthAlertStatus.RESOLVED ? (input.resolvedAt ?? new Date()).toISOString() : null;
  await manager.query(
    `INSERT INTO "gym_health_alerts" (
       "id", "gym_id", "branch_id", "alert_type", "title", "message",
       "metric_label", "threshold_label", "action_key",
       "severity", "status", "resolved_at"
     ) VALUES (
       $1::uuid, $2::uuid, $3::uuid, $4, $5, $6,
       $7, $8, $9,
       $10::"gym_health_alert_sev_enum", $11::"gym_health_alert_status_enum", $12::timestamptz
     ) ON CONFLICT ("id") DO NOTHING`,
    [
      input.id,
      input.gymId,
      input.branchId,
      input.alertType ?? 'LOW_ATTENDANCE',
      input.title,
      input.message,
      input.metricLabel ?? '38% attendance',
      input.thresholdLabel ?? '< 40%',
      input.actionKey ?? 'attendance',
      input.severity ?? GymHealthAlertSeverity.WARNING,
      status,
      resolvedAt,
    ],
  );
}
