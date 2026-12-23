// RESPONSIBILITY: Maps raw MASTER_DB invoice and tenant rows to FE wire contracts and safe CSV buffers (Rules 70, 109, 122).
// FLOW: QueryService/Orchestrator -> pure mappers -> SaaSInvoiceSchema / TenantSchema / CSV.

import { formatMinorUnitsForExport } from '@/core/utils/minor-unit.utils';

import {
  escapeCsvCell,
  mapDbInvoiceStatusToWire,
  toSafeInteger,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-domain/superadmin-billing-invoices-management.domain';

import type {
  InvoiceTenantOptionWireItem,
  InvoiceWireItem,
  RawInvoiceTenantRow,
  RawPlatformInvoiceRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-types/superadmin-billing-invoices-management.types';

function toIsoString(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

/** Projects a DB invoice row into FE SaaSInvoiceSchema (omitting null optional properties). */
export function mapInvoiceRowToWire(row: RawPlatformInvoiceRow): InvoiceWireItem {
  const issuedIso = toIsoString(row.issued_at ?? row.created_at);
  const dueIso = row.due_at ? toIsoString(row.due_at) : issuedIso;
  const resolvedPlan =
    row.plan_name?.trim() ||
    row.subscription_plan_name?.trim() ||
    row.gym_plan_label?.trim() ||
    'Standard';

  const item: InvoiceWireItem = {
    id: row.id,
    tenantId: row.gym_id,
    tenantName: row.gym_name?.trim() || 'Unknown gym',
    amount: toSafeInteger(row.total_minor, 'invoice.total_minor'),
    currency: row.currency.toUpperCase(),
    status: mapDbInvoiceStatusToWire(row.status),
    issuedAt: issuedIso,
    dueDate: dueIso,
    invoiceType: row.invoice_type,
    planName: resolvedPlan,
  };

  if (row.paid_at) item.paidAt = toIsoString(row.paid_at);
  if (row.payment_method && row.payment_method.trim().length > 0) {
    item.paymentMethod = row.payment_method.trim();
  }
  if (row.gym_gst_number && row.gym_gst_number.trim().length > 0) {
    item.taxId = row.gym_gst_number.trim();
  }
  return item;
}

/** Projects an active gym row into the tenant dropdown selector contract. */
export function mapTenantRowToWire(row: RawInvoiceTenantRow): InvoiceTenantOptionWireItem {
  return { id: row.id, name: row.gym_name.trim(), plan: row.plan_label?.trim() || 'Standard' };
}

/** Builds a formula-injection-safe UTF-8 CSV export buffer with exact minor-to-major formatting. */
export function buildInvoicesCsvBuffer(rows: readonly RawPlatformInvoiceRow[]): Buffer {
  const header = [
    'Invoice ID',
    'Invoice Number',
    'Tenant ID',
    'Tenant Name',
    'Plan',
    'Type',
    'Status',
    'Amount',
    'Currency',
    'Issued At',
    'Due Date',
    'Paid At',
    'Payment Method',
    'Reference Number',
  ]
    .map((col) => escapeCsvCell(col))
    .join(',');

  const lines = rows.map((row) => {
    const wire = mapInvoiceRowToWire(row);
    const formattedAmount = formatMinorUnitsForExport(BigInt(wire.amount), wire.currency);
    return [
      wire.id,
      row.invoice_number,
      wire.tenantId,
      wire.tenantName,
      wire.planName,
      wire.invoiceType,
      wire.status,
      formattedAmount,
      wire.currency,
      wire.issuedAt,
      wire.dueDate,
      wire.paidAt ?? '',
      wire.paymentMethod ?? '',
      row.reference_number ?? '',
    ]
      .map((cell) => escapeCsvCell(cell))
      .join(',');
  });

  return Buffer.from([header, ...lines].join('\n'), 'utf8');
}
