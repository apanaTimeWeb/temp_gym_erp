// RESPONSIBILITY: Internal query/write row types and canonical API response contracts for gyms-health-alerts-monitoring.
// FLOW: Repos -> Mappers -> Services/Orchestrator -> Controllers.

import type {
  GymHealthAlertSeverity,
  GymHealthAlertStatus,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-health-alerts-monitoring/health-alerts-monitoring-repositories/gym-health-alert.entity';
import type { PaginationMeta } from '@/core/types/pagination.types';

export interface GymHealthAlertRawRow {
  readonly id: string;
  readonly gym_id: string;
  readonly branch_id: string;
  readonly branch_name: string;
  readonly alert_type: string;
  readonly severity: GymHealthAlertSeverity;
  readonly status: GymHealthAlertStatus;
  readonly title: string;
  readonly message: string;
  readonly metric_label: string;
  readonly threshold_label: string;
  readonly action_key: string;
  readonly detected_at: Date | string;
  readonly resolved_at: Date | string | null;
}

export interface GymHealthAlertSummaryRawRow {
  readonly total_alerts: number | string;
  readonly critical_alerts: number | string;
  readonly warning_alerts: number | string;
  readonly info_alerts: number | string;
}

export interface GymHealthAlertLockedRow {
  readonly id: string;
  readonly branch_id: string;
  readonly status: GymHealthAlertStatus;
  readonly severity: GymHealthAlertSeverity;
  readonly alert_type: string;
}

export interface GymHealthAlertsListFilter {
  readonly gymId: string;
  readonly branchId: string | null;
  readonly severity: GymHealthAlertSeverity | null;
  readonly searchEscaped: string | null;
  readonly page: number;
  readonly limit: number;
}

export interface GymHealthAlertAuditEventInput {
  readonly gymId: string;
  readonly branchId: string;
  readonly actorId: string;
  readonly actorRole: string;
  readonly aggregateId: string;
  readonly correlationId: string;
  readonly eventName: string;
  readonly eventPayload: Record<string, unknown>;
  readonly oldValue: Record<string, unknown>;
  readonly newValue: Record<string, unknown>;
}

export type GymHealthAlertView = {
  readonly id: string;
  readonly gymId: string;
  readonly branchId: string;
  readonly gymName: string;
  readonly branchName: string;
  readonly alertType: string;
  readonly severity: GymHealthAlertSeverity;
  readonly status: GymHealthAlertStatus;
  readonly title: string;
  readonly description: string;
  readonly metric: string;
  readonly threshold: string;
  readonly detectedAt: string;
  readonly resolvedAt: string | null;
  readonly actionKey: string;
};

export type GymHealthAlertSummaryView = {
  readonly totalAlerts: number;
  readonly criticalAlerts: number;
  readonly warningAlerts: number;
  readonly infoAlerts: number;
};

export type GymHealthAlertsListResult = {
  readonly success: true;
  readonly message: string;
  readonly data: GymHealthAlertView[];
  readonly meta: PaginationMeta;
  readonly requestId: string;
};

export type GymHealthAlertsSummaryResult = {
  readonly success: true;
  readonly message: string;
  readonly data: GymHealthAlertSummaryView;
  readonly requestId: string;
};

export type GymHealthAlertDismissResult = {
  readonly success: true;
  readonly message: string;
  readonly data: null;
  readonly requestId: string;
};
