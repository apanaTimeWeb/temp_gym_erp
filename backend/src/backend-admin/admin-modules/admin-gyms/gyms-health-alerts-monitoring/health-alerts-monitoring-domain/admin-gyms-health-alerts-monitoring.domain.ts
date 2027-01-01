// RESPONSIBILITY: Pure domain helpers for severity normalization, LIKE wildcard escaping, and branch/alert ID validation.
// FLOW: Services/Orchestrator -> pure domain validators (zero ORM deps).

import { HEALTH_ALERTS_PATTERNS } from '@/backend-admin/admin-modules/admin-gyms/gyms-health-alerts-monitoring/health-alerts-monitoring-constants/admin-gyms-health-alerts-monitoring.constants';
import {
  HealthAlertsInvalidIdException,
  HealthAlertsInvalidSeverityException,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-health-alerts-monitoring/health-alerts-monitoring-exceptions/admin-gyms-health-alerts-monitoring.exceptions';
import { GymHealthAlertSeverity } from '@/backend-admin/admin-modules/admin-gyms/gyms-health-alerts-monitoring/health-alerts-monitoring-repositories/gym-health-alert.entity';

/** Normalizes severity query filter (`ALL` -> null, `CRITICAL|WARNING|INFO` -> enum). */
export function parseSeverityFilter(raw: string | undefined): GymHealthAlertSeverity | null {
  if (!raw) return null;
  const upper = raw.trim().toUpperCase();
  if (!upper || upper === 'ALL') return null;
  if (upper === GymHealthAlertSeverity.CRITICAL) return GymHealthAlertSeverity.CRITICAL;
  if (upper === GymHealthAlertSeverity.WARNING) return GymHealthAlertSeverity.WARNING;
  if (upper === GymHealthAlertSeverity.INFO) return GymHealthAlertSeverity.INFO;
  throw new HealthAlertsInvalidSeverityException();
}

/** Validates optional branchId filter (`ALL`/empty -> null, otherwise RFC UUID). */
export function parseOptionalBranchId(raw: string | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.toUpperCase() === 'ALL') return null;
  if (!HEALTH_ALERTS_PATTERNS.UUID.test(trimmed)) throw new HealthAlertsInvalidIdException();
  return trimmed.toLowerCase();
}

/** Validates required alert UUID path parameter. */
export function assertAlertUuid(raw: string): string {
  const trimmed = raw.trim();
  if (!HEALTH_ALERTS_PATTERNS.UUID.test(trimmed)) throw new HealthAlertsInvalidIdException();
  return trimmed.toLowerCase();
}

/** Escapes PostgreSQL ILIKE metacharacters (`\`, `%`, `_`). */
export function escapeLikePattern(raw: string | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  return trimmed.replace(/[\\%_]/g, '\\$&');
}
