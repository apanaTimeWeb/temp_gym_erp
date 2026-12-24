// RESPONSIBILITY: Maps raw TENANT_DB rows to canonical JSON view DTOs and Rule 117 Markdown RAG projections.
// FLOW: QueryService -> mappers -> HTTP response.

import type {
  GymHealthAlertRawRow,
  GymHealthAlertSummaryRawRow,
  GymHealthAlertSummaryView,
  GymHealthAlertView,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-health-alerts-monitoring/health-alerts-monitoring-types/admin-gyms-health-alerts-monitoring.types';

function toIso(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function escapeCell(value: string): string {
  return value.replace(/[\r\n|]+/g, ' ').trim();
}

export function mapHealthAlertRow(row: GymHealthAlertRawRow): GymHealthAlertView {
  return {
    id: row.id,
    gymId: row.gym_id,
    branchId: row.branch_id,
    gymName: row.branch_name,
    branchName: row.branch_name,
    alertType: row.alert_type,
    severity: row.severity,
    status: row.status,
    title: row.title,
    description: row.message,
    metric: row.metric_label,
    threshold: row.threshold_label,
    detectedAt: toIso(row.detected_at),
    resolvedAt: row.resolved_at ? toIso(row.resolved_at) : null,
    actionKey: row.action_key,
  };
}

export function mapHealthAlertsSummaryRow(row: GymHealthAlertSummaryRawRow | undefined): GymHealthAlertSummaryView {
  return {
    totalAlerts: Number(row?.total_alerts ?? 0),
    criticalAlerts: Number(row?.critical_alerts ?? 0),
    warningAlerts: Number(row?.warning_alerts ?? 0),
    infoAlerts: Number(row?.info_alerts ?? 0),
  };
}

export function formatAlertsListAsRag(alerts: readonly GymHealthAlertView[], total: number): string {
  if (alerts.length === 0) return `# Gym Health Alerts\n\nNo active health alerts found (total: ${total}).`;
  const lines = [
    `# Gym Health Alerts (${alerts.length} of ${total})`,
    '',
    '| Severity | Branch | Type | Title | Metric | Threshold | Detected At |',
    '|---|---|---|---|---|---|---|',
    ...alerts.map(
      (a) => `| ${a.severity} | ${escapeCell(a.branchName)} | ${escapeCell(a.alertType)} | ${escapeCell(a.title)} | ${escapeCell(a.metric)} | ${escapeCell(a.threshold)} | ${a.detectedAt} |`,
    ),
  ];
  return lines.join('\n');
}

export function formatAlertsSummaryAsRag(summary: GymHealthAlertSummaryView): string {
  return [
    '# Gym Health Alerts Summary',
    '',
    `- Total Active Alerts: ${summary.totalAlerts}`,
    `- Critical: ${summary.criticalAlerts}`,
    `- Warning: ${summary.warningAlerts}`,
    `- Info: ${summary.infoAlerts}`,
  ].join('\n');
}
