// RESPONSIBILITY: Pure domain helpers for severity classification, ISO date validation, LIKE escaping, and recursive PII/secret redaction.
// FLOW: QueryService / Mapper -> pure helpers (zero ORM deps).

import {
  AUDIT_LOGS_DEFAULTS,
  AUDIT_LOGS_HIGH_ACTION_PATTERN,
  AUDIT_LOGS_MEDIUM_ACTION_PATTERN,
} from '@/backend-admin/admin-modules/admin-security/security-audit-logs-explorer/audit-logs-explorer-constants/admin-security-audit-logs-explorer.constants';
import { AuditLogsInvalidRangeException } from '@/backend-admin/admin-modules/admin-security/security-audit-logs-explorer/audit-logs-explorer-exceptions/admin-security-audit-logs-explorer.exceptions';

import type { AuditLogSeverity } from '@/backend-admin/admin-modules/admin-security/security-audit-logs-explorer/audit-logs-explorer-types/admin-security-audit-logs-explorer.types';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MS_PER_DAY = 86_400_000;
const HIGH_RE = new RegExp(AUDIT_LOGS_HIGH_ACTION_PATTERN, 'i');
const MEDIUM_RE = new RegExp(AUDIT_LOGS_MEDIUM_ACTION_PATTERN, 'i');
const SENSITIVE_KEY_RE =
  /(password|passcode|token|secret|authorization|cookie|api[_-]?key|aadhaar|pan|ssn|card|cvv|otp|pin|salt|hash|private[_-]?key|email|phone)/i;

function isValidIsoDate(value: string | undefined): value is string {
  if (!value || !ISO_DATE_RE.test(value)) return false;
  const dt = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(dt.getTime()) && dt.toISOString().slice(0, 10) === value;
}

export function classifyAuditSeverity(action: string): AuditLogSeverity {
  if (HIGH_RE.test(action)) return 'HIGH';
  if (MEDIUM_RE.test(action)) return 'MEDIUM';
  return 'LOW';
}

export function validateAuditDateBounds(from?: string, to?: string): { from?: string; to?: string } {
  if (from && !isValidIsoDate(from)) throw new AuditLogsInvalidRangeException();
  if (to && !isValidIsoDate(to)) throw new AuditLogsInvalidRangeException();
  if (from && to) {
    if (from > to) throw new AuditLogsInvalidRangeException();
    const span = Math.floor((Date.parse(`${to}T00:00:00.000Z`) - Date.parse(`${from}T00:00:00.000Z`)) / MS_PER_DAY) + 1;
    if (span <= 0 || span > AUDIT_LOGS_DEFAULTS.MAX_RANGE_DAYS) throw new AuditLogsInvalidRangeException();
  }
  return { from, to };
}

export function escapeIlikePattern(search: string | undefined): string | undefined {
  const trimmed = search?.trim();
  if (!trimmed) return undefined;
  return `%${trimmed.replace(/[\\%_]/g, (ch) => `\\${ch}`)}%`;
}

export function redactAuditSnapshot(value: unknown, depth = 0): unknown {
  if (value === null || value === undefined) return value;
  if (depth >= AUDIT_LOGS_DEFAULTS.MAX_REDACT_DEPTH) return '[TRUNCATED]';
  if (Array.isArray(value)) return value.map((item) => redactAuditSnapshot(item, depth + 1));
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = SENSITIVE_KEY_RE.test(k) ? '[REDACTED]' : redactAuditSnapshot(v, depth + 1);
    }
    return out;
  }
  if (typeof value === 'string' && /bearer\s+[a-z0-9._-]+/i.test(value)) {
    return '[REDACTED]';
  }
  return value;
}

export function redactAuditObject(value: Record<string, unknown> | null): Record<string, unknown> | undefined {
  if (!value || typeof value !== 'object') return undefined;
  return redactAuditSnapshot(value, 0) as Record<string, unknown>;
}
