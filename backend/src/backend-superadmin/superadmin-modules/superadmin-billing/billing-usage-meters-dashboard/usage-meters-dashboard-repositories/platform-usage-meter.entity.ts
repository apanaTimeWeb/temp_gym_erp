// RESPONSIBILITY: Owns authoritative TypeORM entity for MASTER_DB.platform_usage_meters (Rules 39A, 58, 71).
// FLOW: billing-usage-meters-dashboard -> PlatformUsageMeterEntity -> MASTER_DB.platform_usage_meters.

import { Column, Entity } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity';

/** Daily tenant resource/usage metering table (calendar date YYYY-MM-DD — Rule 71). */
@Entity({ name: 'platform_usage_meters' })
export class PlatformUsageMeterEntity extends BaseMasterEntity {
  @Column({ name: 'gym_id', type: 'uuid' })
  gymId!: string;

  @Column({ name: 'metric_key', type: 'varchar', length: 80 })
  metricKey!: string;

  @Column({ name: 'metric_value', type: 'bigint', default: 0 })
  metricValue!: string;

  @Column({ name: 'period_date', type: 'date' })
  periodDate!: string;
}
