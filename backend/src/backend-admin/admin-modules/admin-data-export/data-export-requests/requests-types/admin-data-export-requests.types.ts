// RESPONSIBILITY: Internal write/audit input and canonical response types for data-export-requests.
// FLOW: Repos -> Orchestrator -> CommandController.

import type {
  DataExportFormat,
  DataExportType,
} from '@/backend-admin/admin-modules/admin-data-export/data-export-requests/requests-repositories/data-export-request.entity';

export interface DataExportInsertInput {
  readonly id: string;
  readonly gymId: string;
  readonly branchId: string | null;
  readonly requestedByUserId: string;
  readonly exportType: DataExportType;
  readonly exportFormat: DataExportFormat;
  readonly fromDate: string;
  readonly toDate: string;
  readonly presetId: string | null;
  readonly expiresAt: Date;
}

export interface DataExportAuditEventInput {
  readonly gymId: string;
  readonly branchId: string | null;
  readonly actorId: string;
  readonly actorRole: string;
  readonly aggregateId: string;
  readonly correlationId: string;
  readonly eventName: string;
  readonly eventPayload: Record<string, unknown>;
  readonly newValue: Record<string, unknown>;
}

export type DataExportQueuedPayload = {
  readonly requestId: string;
  readonly status: 'QUEUED';
  readonly dataType: DataExportType;
  readonly format: DataExportFormat;
  readonly fromDate: string;
  readonly toDate: string;
  readonly branchId: string | null;
  readonly expiresAt: string;
};

export type DataExportQueuedResult = {
  readonly success: true;
  readonly message: string;
  readonly data: DataExportQueuedPayload;
  readonly requestId: string;
};

export interface DataExportBranchView {
  readonly id: string;
  readonly name: string;
  readonly isPrimary: boolean;
}

export type DataExportBranchesResult = {
  readonly success: true;
  readonly message: string;
  readonly data: DataExportBranchView[];
  readonly requestId: string;
};
