// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.data_export_requests (Rules 0G, 32, 39A, 58, 95, 110).
// FLOW: admin-data-export/data-export-requests -> DataExportRequestEntity (48h expiry window — Rule 110).

import { Column, Entity } from 'typeorm';

import { BaseTenantEntity } from '@/core/entities/base-tenant.entity';

/** Async tenant export job statuses. */
export enum DataExportStatus {
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
  EXPIRED = 'EXPIRED',
  FAILED = 'FAILED',
}

/** Tracks async CSV/ZIP export jobs storing private object storage keys only (Rule 32 & Rule 110). */
@Entity({ name: 'data_export_requests' })
export class DataExportRequestEntity extends BaseTenantEntity {
  @Column({ name: 'requested_by_user_id', type: 'uuid' })
  requestedByUserId!: string;

  @Column({ name: 'export_type', type: 'varchar', length: 64 })
  exportType!: string;

  @Column({ name: 'object_key', type: 'varchar', length: 255, nullable: true })
  objectKey!: string | null;

  @Column({
    name: 'status',
    type: 'enum',
    enum: DataExportStatus,
    enumName: 'data_export_status_enum',
    default: DataExportStatus.PENDING,
  })
  status!: DataExportStatus;

  @Column({ name: 'expires_at', type: 'timestamptz' })
  expiresAt!: Date;
}
