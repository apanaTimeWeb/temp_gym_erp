// RESPONSIBILITY: Internal MASTER_DB row types and canonical API response contracts for security-audit-logs-explorer.
// FLOW: ReadRepository -> Mapper -> QueryService -> QueryController.

export type AuditLogSeverity = 'HIGH' | 'MEDIUM' | 'LOW';

export interface AuditLogRawRow {
  readonly id: string;
  readonly createdAt: string;
  readonly branchId: string | null;
  readonly actorId: string;
  readonly actorRole: string;
  readonly action: string;
  readonly entityType: string;
  readonly entityId: string;
  readonly oldValue: Record<string, unknown> | null;
  readonly newValue: Record<string, unknown> | null;
  readonly correlationId: string | null;
  readonly ipAddress: string | null;
}

export interface AuditLogView {
  readonly id: string;
  readonly timestamp: string;
  readonly action: string;
  readonly actor: string;
  readonly actorRole: string;
  readonly entityType: string;
  readonly entityId: string;
  readonly branchId: string;
  readonly details: string;
  readonly severity: AuditLogSeverity;
}

export interface AuditLogDetailView extends AuditLogView {
  readonly metadata: { readonly correlationId: string | null; readonly actorRole: string };
  readonly ipAddress?: string;
  readonly before?: Record<string, unknown>;
  readonly after?: Record<string, unknown>;
}

export interface AuditLogKpisView {
  readonly totalLogs: number;
  readonly actionsToday: number;
  readonly uniqueActors: number;
  readonly criticalEvents: number;
}

export interface AuditLogPaginationMeta {
  readonly page: number;
  readonly limit: number;
  readonly total: number;
  readonly totalPages: number;
  readonly hasNextPage: boolean;
  readonly hasPrevPage: boolean;
}

export type AuditLogsListResult = {
  readonly success: true;
  readonly message: string;
  readonly data: AuditLogView[];
  readonly meta: AuditLogPaginationMeta;
  readonly requestId: string;
};

export type AuditLogDetailResult = {
  readonly success: true;
  readonly message: string;
  readonly data: AuditLogDetailView;
  readonly requestId: string;
};

export type AuditLogKpisResult = {
  readonly success: true;
  readonly message: string;
  readonly data: AuditLogKpisView;
  readonly requestId: string;
};

export type AuditLogActorsResult = {
  readonly success: true;
  readonly message: string;
  readonly data: { readonly actors: string[] };
  readonly requestId: string;
};
