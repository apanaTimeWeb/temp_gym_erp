// RESPONSIBILITY: Repeat-safe disposable PG seed helper for data_export_requests verification (Rules 24, 39A, 110).
// FLOW: Disposable PG verification script -> seedDataExportFixture() -> idempotent INSERT ON CONFLICT DO NOTHING.

import {
  DataExportFormat,
  DataExportStatus,
  DataExportType,
} from '@/backend-admin/admin-modules/admin-data-export/data-export-requests/requests-repositories/data-export-request.entity';

import type { EntityManager } from 'typeorm';

export interface DataExportSeedInput {
  readonly id: string;
  readonly gymId: string;
  readonly branchId: string | null;
  readonly requestedByUserId: string;
  readonly exportType?: DataExportType;
  readonly exportFormat?: DataExportFormat;
  readonly fromDate?: string;
  readonly toDate?: string;
  readonly presetId?: string | null;
  readonly expiresAt?: Date;
}

/** Inserts a deterministic PENDING export request idempotently (safe to call twice). */
export async function seedDataExportFixture(
  manager: EntityManager,
  input: DataExportSeedInput,
): Promise<void> {
  const expiresAt = input.expiresAt ?? new Date(Date.now() + 48 * 3_600_000);
  await manager.query(
    `INSERT INTO "data_export_requests" (
       "id", "gym_id", "branch_id", "requested_by_user_id",
       "export_type", "export_format", "from_date", "to_date",
       "preset_id", "object_key", "failure_code", "completed_at",
       "status", "expires_at"
     ) VALUES (
       $1::uuid, $2::uuid, $3::uuid, $4::uuid,
       $5, $6, $7::date, $8::date,
       $9, NULL, NULL, NULL,
       $10::"data_export_status_enum", $11::timestamptz
     ) ON CONFLICT ("id") DO NOTHING`,
    [
      input.id,
      input.gymId,
      input.branchId,
      input.requestedByUserId,
      input.exportType ?? DataExportType.MEMBERS,
      input.exportFormat ?? DataExportFormat.CSV,
      input.fromDate ?? '2026-10-01',
      input.toDate ?? '2026-10-31',
      input.presetId ?? null,
      DataExportStatus.PENDING,
      expiresAt.toISOString(),
    ],
  );
}
