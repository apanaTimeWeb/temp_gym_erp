// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.gym_health_alerts (Rules 0G, 39A, 58, 95).
// FLOW: admin-gyms/gyms-health-alerts-monitoring -> GymHealthAlertEntity.

import { Column, Entity } from 'typeorm';

import { BaseBranchEntity } from '@/core/entities/base-branch.entity';

/** Severity level enum for tenant branch operational health alerts. */
export enum GymHealthAlertSeverity {
  INFO = 'INFO',
  WARNING = 'WARNING',
  CRITICAL = 'CRITICAL',
}

/** Resolution status enum for branch health alerts. */
export enum GymHealthAlertStatus {
  OPEN = 'OPEN',
  ACKNOWLEDGED = 'ACKNOWLEDGED',
  RESOLVED = 'RESOLVED',
}

/** Branch-scoped operational anomaly alert table (zero cross-DB FKs; dismissed_by_user_id is logical UUID). */
@Entity({ name: 'gym_health_alerts' })
export class GymHealthAlertEntity extends BaseBranchEntity {
  @Column({ name: 'alert_type', type: 'varchar', length: 48, default: 'OPERATIONAL' })
  alertType!: string;

  @Column({ name: 'title', type: 'varchar', length: 160 })
  title!: string;

  @Column({ name: 'message', type: 'varchar', length: 500 })
  message!: string;

  @Column({ name: 'metric_label', type: 'varchar', length: 120, default: '' })
  metricLabel!: string;

  @Column({ name: 'threshold_label', type: 'varchar', length: 120, default: '' })
  thresholdLabel!: string;

  @Column({ name: 'action_key', type: 'varchar', length: 64, default: 'view_details' })
  actionKey!: string;

  @Column({
    name: 'severity',
    type: 'enum',
    enum: GymHealthAlertSeverity,
    enumName: 'gym_health_alert_sev_enum',
    default: GymHealthAlertSeverity.WARNING,
  })
  severity!: GymHealthAlertSeverity;

  @Column({
    name: 'status',
    type: 'enum',
    enum: GymHealthAlertStatus,
    enumName: 'gym_health_alert_status_enum',
    default: GymHealthAlertStatus.OPEN,
  })
  status!: GymHealthAlertStatus;

  @Column({ name: 'detected_at', type: 'timestamptz', default: () => 'now()' })
  detectedAt!: Date;

  @Column({ name: 'resolved_at', type: 'timestamptz', nullable: true })
  resolvedAt!: Date | null;

  @Column({ name: 'dismissed_by_user_id', type: 'uuid', nullable: true })
  dismissedByUserId!: string | null;
}
