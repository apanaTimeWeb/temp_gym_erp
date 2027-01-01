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

/** Canonical export dataset types (Rule 95). */
export enum DataExportType {
  MEMBERS = 'MEMBERS',
  PAYMENTS = 'PAYMENTS',
  ATTENDANCE = 'ATTENDANCE',
  STAFF = 'STAFF',
  FULL_REPORT = 'FULL_REPORT',
}

/** Canonical export file formats (Rule 95). */
export enum DataExportFormat {
  CSV = 'CSV',
  XLSX = 'XLSX',
  PDF = 'PDF',
}

/** Tracks async CSV/XLSX/PDF export jobs storing private object storage keys only (Rule 32 & Rule 110). */
@Entity({ name: 'data_export_requests' })
export class DataExportRequestEntity extends BaseTenantEntity {
  @Column({ name: 'requested_by_user_id', type: 'uuid' })
  requestedByUserId!: string;

  @Column({ name: 'export_type', type: 'varchar', length: 64 })
  exportType!: DataExportType;

  @Column({ name: 'export_format', type: 'varchar', length: 16, default: DataExportFormat.CSV })
  exportFormat!: DataExportFormat;

  @Column({ name: 'from_date', type: 'date', nullable: true })
  fromDate!: string | null;

  @Column({ name: 'to_date', type: 'date', nullable: true })
  toDate!: string | null;

  @Column({ name: 'preset_id', type: 'varchar', length: 40, nullable: true })
  presetId!: string | null;

  @Column({ name: 'object_key', type: 'varchar', length: 255, nullable: true })
  objectKey!: string | null;

  @Column({ name: 'failure_code', type: 'varchar', length: 64, nullable: true })
  failureCode!: string | null;

  @Column({ name: 'completed_at', type: 'timestamptz', nullable: true })
  completedAt!: Date | null;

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
