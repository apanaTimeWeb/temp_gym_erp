// RESPONSIBILITY: Pure mapper applying Rule 35 PII masking, BigInt minor precision, and OVERDUE/PENDING status.
// FLOW: QueryService -> mapSalesPendingPayments() -> JSON or RAG mapper.

import { SALES_PENDING_DEFAULTS } from '@/backend-admin/admin-modules/admin-sales/sales-pending-payments/pending-payments-constants/admin-sales-pending-payments.constants';
import {
  deriveBillingCycle,
  maskEmail,
  maskPhone,
} from '@/backend-admin/admin-modules/admin-sales/sales-pending-payments/pending-payments-domain/admin-sales-pending-payments.domain';

import type {
  SalesPendingDataView,
  SalesPendingItemView,
  SalesPendingRawRow,
} from '@/backend-admin/admin-modules/admin-sales/sales-pending-payments/pending-payments-types/admin-sales-pending-payments.types';

function toBigIntSafe(raw: string | undefined | null): bigint {
  try {
    const v = BigInt(raw ?? '0');
    return v < 0n ? 0n : v;
  } catch {
    return 0n;
  }
}

function toSafeInt(val: bigint): number {
  const max = BigInt(Number.MAX_SAFE_INTEGER);
  return Number(val > max ? max : val);
}

/** Maps pending-dues rows into PII-masked, uppercase-enum payload matching FE schema + PaginationMeta. */
export function mapSalesPendingPayments(
  rows: readonly SalesPendingRawRow[],
  total: number,
  page: number,
  limit: number,
): SalesPendingDataView {
  const safeTotal = Math.max(0, total);
  const members: SalesPendingItemView[] = rows.map((r) => {
    const paid = toBigIntSafe(r.paidMinor);
    const pending = toBigIntSafe(r.dueMinor);
    const daysOverdue = Math.max(0, Number(r.daysOverdue ?? 0));

    return {
      id: r.subscriptionId,
      memberId: r.memberId,
      name: r.memberName,
      email: maskEmail(r.memberEmail),
      phone: maskPhone(r.memberPhone),
      gender: (r.memberGender ?? 'UNKNOWN').toUpperCase(),
      branch: r.branchName,
      planId: r.planId,
      plan: r.planName,
      billingCycle: deriveBillingCycle(r.startDate, r.expiryDate),
      currencyCode: r.currencyCode || SALES_PENDING_DEFAULTS.CURRENCY,
      status: daysOverdue > 0 ? 'OVERDUE' : 'PENDING',
      joinDate: r.joinDate,
      expiryDate: r.expiryDate,
      paidAmount: toSafeInt(paid),
      paidAmountMinor: paid.toString(),
      pendingAmount: toSafeInt(pending),
      pendingAmountMinor: pending.toString(),
      daysOverdue,
      ...(r.memberPhoto ? { photo: r.memberPhoto } : {}),
      createdAt: r.createdAt,
    };
  });

  return {
    members,
    total: safeTotal,
    meta: {
      page,
      limit,
      total: safeTotal,
      totalPages: Math.ceil(safeTotal / Math.max(1, limit)),
    },
  };
}
