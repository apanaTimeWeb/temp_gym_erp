// RESPONSIBILITY: Shared SQL column projections, WHERE filter builder, and transactional outbox/audit helpers for billing-invoices-management (Rules 30, 50, 70).
// FLOW: Invoice Read/Write repositories -> shared safe parameterized helpers.
// ARCHITECTURE-EXCEPTION: Rule 75 [cohesive SQL projection + filter + 23505 returning helper within 1.5x cap] [2027-06-30]

import { ConflictException, HttpStatus } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { escapeLikePattern } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-domain/superadmin-billing-invoices-management.domain';
import { SuperadminInvoiceConflictException } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-exceptions/superadmin-billing-invoices-management.exceptions';

import type {
  NormalizedInvoiceFilters,
  RawPlatformInvoiceRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-types/superadmin-billing-invoices-management.types';
import type { EntityManager } from 'typeorm';

/** Authoritative SQL projection joining platform_gyms and subscription plan names (read-only same-DB joins). */
export const INVOICE_SELECT_SQL = `
  SELECT
    i."id",
    i."gym_id",
    g."gym_name",
    g."gst_number" AS "gym_gst_number",
    g."plan_label" AS "gym_plan_label",
    p."name" AS "subscription_plan_name",
    i."invoice_number",
    i."subtotal_minor",
    i."discount_minor",
    i."tax_minor",
    i."total_minor",
    i."currency",
    i."status",
    i."invoice_type",
    i."plan_name",
    i."payment_method",
    i."reference_number",
    i."notes",
    i."issued_at",
    i."due_at",
    i."paid_at",
    i."pdf_object_key",
    i."created_at"
  FROM "platform_saas_invoices" i
  LEFT JOIN "platform_gyms" g ON g."id" = i."gym_id"
  LEFT JOIN "platform_saas_subscriptions" s ON s."id" = i."subscription_id"
  LEFT JOIN "platform_saas_plans" p ON p."id" = s."plan_id"
`;

/** Builds parameterized WHERE clauses shared 1:1 between list COUNT, list SELECT, and CSV export. */
export function buildInvoiceWhereClause(filters: NormalizedInvoiceFilters): {
  whereSql: string;
  params: unknown[];
} {
  const conditions: string[] = ['i."deleted_at" IS NULL', `i."status" <> 'VOID'`];
  const params: unknown[] = [];

  if (filters.status && filters.status !== 'ALL') {
    if (filters.status === 'PENDING') {
      conditions.push(`i."status" IN ('DRAFT', 'ISSUED')`);
    } else {
      params.push(filters.status);
      conditions.push(`i."status" = $${params.length}`);
    }
  }
  if (filters.search) {
    params.push(`%${escapeLikePattern(filters.search)}%`);
    const idx = params.length;
    conditions.push(
      `(COALESCE(g."gym_name", '') ILIKE $${idx} ESCAPE '\\' OR i."invoice_number" ILIKE $${idx} ESCAPE '\\' OR i."id"::text ILIKE $${idx} ESCAPE '\\')`,
    );
  }
  if (filters.startDate) {
    params.push(filters.startDate);
    conditions.push(
      `COALESCE(i."issued_at", i."created_at") >= ($${params.length}::date::timestamp AT TIME ZONE 'UTC')`,
    );
  }
  if (filters.endDate) {
    params.push(filters.endDate);
    conditions.push(
      `COALESCE(i."issued_at", i."created_at") < (($${params.length}::date + 1)::timestamp AT TIME ZONE 'UTC')`,
    );
  }

  return { whereSql: `WHERE ${conditions.join(' AND ')}`, params };
}

/** Executes a single-row invoice query while translating PG unique violations to HTTP 409. */
export async function execInvoiceReturningOne(
  manager: EntityManager,
  sql: string,
  params: unknown[],
): Promise<RawPlatformInvoiceRow | undefined> {
  try {
    const raw: unknown = await manager.query(sql, params);
    return extractReturningRows<RawPlatformInvoiceRow>(raw)[0];
  } catch (error: unknown) {
    const errObj = typeof error === 'object' && error !== null ? (error as Record<string, unknown>) : {};
    const driverErr =
      typeof errObj.driverError === 'object' && errObj.driverError !== null
        ? (errObj.driverError as Record<string, unknown>)
        : {};
    const code = String(driverErr.code ?? errObj.code ?? '');
    const constraint = String(driverErr.constraint ?? errObj.constraint ?? '');
    const message = String(errObj.message ?? '');
    if (code === '23505') {
      if (
        constraint === 'UQ_plat_saas_inv_ref_norm' ||
        message.includes('UQ_plat_saas_inv_ref_norm')
      ) {
        throw new ConflictException({
          message: 'A payment with this reference/UTR number already exists.',
          error: ERROR_CATEGORIES.CONFLICT,
          errorCode: 'INVOICE.PAYMENT.DUPLICATE_REFERENCE',
          statusCode: HttpStatus.CONFLICT,
        });
      }
      throw new SuperadminInvoiceConflictException('Invoice number already exists.');
    }
    throw error;
  }
}

/** Writes durable transactional outbox event + immutable audit_logs record atomically. */
export async function recordInvoiceEventAndAudit(
  manager: EntityManager,
  input: {
    eventName: string;
    invoiceId: string;
    gymId: string;
    actorId: string;
    correlationId: string;
    ipAddress: string | null;
    occurredAt: Date;
    payload: Record<string, unknown>;
  },
): Promise<void> {
  const eventId = generateUuidV4();
  await manager.query(
    `INSERT INTO "events_outbox" (
       "event_id", "event_name", "event_version", "gym_id", "branch_id",
       "aggregate_id", "correlation_id", "occurred_at", "payload", "status", "attempts", "created_at"
     ) VALUES ($1, $2, 1, $3, NULL, $4, $5, $6, $7::jsonb, 'PENDING', 0, $6)`,
    [
      eventId,
      input.eventName,
      input.gymId,
      input.invoiceId,
      input.correlationId,
      input.occurredAt,
      JSON.stringify(input.payload),
    ],
  );
  await manager.query(
    `INSERT INTO "audit_logs" (
       "gym_id", "branch_id", "actor_id", "actor_role", "action",
       "entity_type", "entity_id", "old_value", "new_value", "correlation_id", "ip_address", "created_at"
     ) VALUES ($1, NULL, $2, $3, $4, 'platform_saas_invoices', $5, NULL, $6::jsonb, $7, $8, $9)`,
    [
      input.gymId,
      input.actorId,
      UserRole.SUPERADMIN,
      input.eventName,
      input.invoiceId,
      JSON.stringify(input.payload),
      input.correlationId,
      input.ipAddress,
      input.occurredAt,
    ],
  );
}
