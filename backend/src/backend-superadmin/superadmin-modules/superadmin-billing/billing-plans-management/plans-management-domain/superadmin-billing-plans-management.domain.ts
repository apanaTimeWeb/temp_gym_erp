// RESPONSIBILITY: Pure deterministic domain helpers for billing-plans-management (code slug, SQL sort allowlist, safe integers, features cleanup — Rule 70).
// FLOW: DTOs/Repositories/Mappers -> pure helpers (zero NestJS/DB/IO dependencies).

import { SuperadminPlanInvalidPayloadException } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-exceptions/superadmin-billing-plans-management.exceptions';

import type {
  PlanSortField,
  PlanSortOrder,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-types/superadmin-billing-plans-management.types';

const SORT_SQL_MAP: Readonly<Record<PlanSortField, string>> = Object.freeze({
  name: 'LOWER(p."name")',
  priceMonthly: 'p."price_minor"',
  maxMembers: 'p."member_limit"',
});

/** Resolves allowlisted SQL ORDER BY expression preventing injection. */
export function resolvePlanOrderBySql(sortBy: PlanSortField, order: PlanSortOrder): string {
  const col = SORT_SQL_MAP[sortBy] ?? SORT_SQL_MAP.name;
  const dir = order === 'desc' ? 'DESC' : 'ASC';
  return `${col} ${dir}, p."id" ASC`;
}

/** Builds a <=40 char unique uppercase code from plan name plus random hex suffix. */
export function buildPlanCode(name: string, randomHex: string): string {
  const slug = name
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 30);
  const base = slug || 'PLAN';
  return `${base}_${randomHex.toUpperCase().slice(0, 8)}`;
}

/** Escapes LIKE/ILIKE wildcard characters so user search never acts as a glob pattern. */
export function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, '\\$&');
}

/** Converts PostgreSQL integer/bigint values safely into JS integers. */
export function toSafeInteger(raw: string | number, label: string): number {
  const value = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(value) || !Number.isSafeInteger(value)) {
    throw new SuperadminPlanInvalidPayloadException(`${label} exceeds safe integer bounds.`);
  }
  return value;
}

/** Parses optional PostgreSQL numeric(10,2) strings safely (returns undefined when null). */
export function toOptionalFiniteNumber(
  raw: string | number | null | undefined,
): number | undefined {
  if (raw === null || raw === undefined) return undefined;
  const value = typeof raw === 'number' ? raw : Number(raw);
  return Number.isFinite(value) ? value : undefined;
}

/** Normalizes JSONB features array strictly to non-empty trimmed strings. */
export function parseFeaturesArray(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((entry): entry is string => typeof entry === 'string')
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);
}
