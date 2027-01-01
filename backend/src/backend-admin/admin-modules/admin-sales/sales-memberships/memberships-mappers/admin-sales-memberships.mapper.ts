// RESPONSIBILITY: Pure mapper applying Rule 35 PII masking, BigInt minor precision, and effective expiry status.
// FLOW: QueryService -> mapSalesMemberships() -> JSON or RAG mapper.

import { SALES_MEMBERSHIPS_DEFAULTS } from '@/backend-admin/admin-modules/admin-sales/sales-memberships/memberships-constants/admin-sales-memberships.constants';
import {
  deriveBillingCycle,
  maskEmail,
  maskPhone,
} from '@/backend-admin/admin-modules/admin-sales/sales-memberships/memberships-domain/admin-sales-memberships.domain';

import type {
  SalesMembershipItemView,
  SalesMembershipRawRow,
  SalesMembershipsDataView,
} from '@/backend-admin/admin-modules/admin-sales/sales-memberships/memberships-types/admin-sales-memberships.types';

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

/** Maps raw subscription rows into masked, uppercase-enum membership list payload + PaginationMeta. */
export function mapSalesMemberships(
  rows: readonly SalesMembershipRawRow[],
  total: number,
  page: number,
  limit: number,
): SalesMembershipsDataView {
  const safeTotal = Math.max(0, total);
  const members: SalesMembershipItemView[] = rows.map((r) => {
    const paid = toBigIntSafe(r.paidMinor);
    const pending = toBigIntSafe(r.dueMinor);
    const rawStatus = (r.status || 'ACTIVE').toUpperCase();
    const effectiveStatus = rawStatus === 'EXPIRED' || (rawStatus === 'ACTIVE' && r.daysLeft <= 0) ? 'EXPIRED' : rawStatus;

    return {
      id: r.subscriptionId,
      memberId: r.memberId,
      name: r.memberName,
      email: maskEmail(r.memberEmail),
      phone: maskPhone(r.memberPhone),
      gender: (r.memberGender ?? 'UNKNOWN').toUpperCase(),
      branch: r.branchName,
      planId: r.planId,
      plan: {
        id: r.planId,
        name: r.planName,
        tier: (r.planTier || 'BRONZE').toUpperCase(),
      },
      billingCycle: deriveBillingCycle(r.startDate, r.expiryDate),
      currencyCode: r.currencyCode || SALES_MEMBERSHIPS_DEFAULTS.CURRENCY,
      status: effectiveStatus,
      joinDate: r.joinDate,
      startDate: r.startDate,
      expiryDate: r.expiryDate,
      paidAmount: toSafeInt(paid),
      paidAmountMinor: paid.toString(),
      pendingAmount: toSafeInt(pending),
      pendingAmountMinor: pending.toString(),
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
