// RESPONSIBILITY: Strict TypeScript types for member_payments_history.
export interface MemberPaymentItem {
  readonly id: string;
  readonly amountMinor: number;
  readonly gstMinor: number;
  readonly discountMinor?: number;
  readonly currency: string;
  readonly method: string;
  readonly status: string;
  readonly invoiceNumber?: string | null;
  readonly receiptNumber: string | null;
  readonly paidAt: string;
  readonly notes?: string | null;
}

export interface MemberPaymentsQueryTenantScope {
  readonly tenantId?: string;
  readonly branchId?: string;
  readonly userId?: string;
}
