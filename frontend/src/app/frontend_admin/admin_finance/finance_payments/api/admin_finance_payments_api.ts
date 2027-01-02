// RESPONSIBILITY: Owns typed API operations for finance_payments; it does not implement the global HTTP transport or backend authorization.
// DATA FLOW: feature hook/view → feature API client → apiFetch host transport → typed ApiResponse/data validation → UI/cache (admin_finance/finance_payments/api/admin_finance_payments_api.ts)

import { z } from 'zod';
import { ADMIN_FINANCE_PAYMENTS_API } from '@/app/frontend_admin/admin_finance/finance_payments/config/admin_finance_payments.url_config';
import { financeSummarySchema, paymentSchema } from '@/app/frontend_admin/admin_finance/finance_payments/schemas/AdminFinancePaymentsSchemas';
import type { FinanceSummary, Payment } from '@/app/frontend_admin/admin_finance/finance_payments/types/AdminFinancePaymentsTypes';
import { adminFinancePaymentsApiFetch as apiFetch } from '@/app/frontend_admin/admin_finance/finance_payments/utils/AdminFinancePaymentsApiResponse';

const paymentsListResponseSchema = z.object({
  payments: z.array(paymentSchema),
  total: z.number(),
});

export const paymentRecordOptionsSchema = z.object({
  branches: z.array(z.object({ id: z.string(), name: z.string() })),
  members: z.array(z.object({ id: z.string(), name: z.string(), branchId: z.string() })),
});

export const recordPaymentResponseSchema = z.object({
  paymentId: z.string(),
  invoiceNumber: z.string(),
  receiptNumber: z.string(),
  journalId: z.string(),
  amountMinor: z.number().int().positive(),
  gstAmountMinor: z.number().int().nonnegative(),
  currency: z.string(),
  status: z.string(),
});

export const refundPaymentResponseSchema = z.object({
  refundId: z.string(),
  paymentId: z.string(),
  reversalJournalId: z.string(),
  refundedAmountMinor: z.number().int().positive(),
  totalRefundedMinor: z.number().int().positive(),
  paymentStatus: z.string(),
  currency: z.string(),
  couponReversed: z.boolean(),
});

export type PaymentRecordOptions = z.infer<typeof paymentRecordOptionsSchema>;
export type RecordPaymentPayload = {
  branchId: string;
  memberId: string;
  amountMinor: number;
  currency: string;
  method: string;
  taxRateBps: number;
  notes?: string;
};
export type RefundPaymentPayload = {
  amountMinor?: number;
  reason: string;
};

export const AdminFinanceApi = {
  fetchPayments: async (params?: Record<string, string>) => {
    const query = new URLSearchParams();
    Object.entries(params ?? {}).forEach(([key, value]) => query.set(key, value));
    const suffix = query.toString() ? `?${query.toString()}` : '';
    return apiFetch<{ payments: Payment[]; total: number }>(`${ADMIN_FINANCE_PAYMENTS_API.payments}${suffix}`, {
      method: 'GET',
      dataSchema: paymentsListResponseSchema,
    });
  },
  fetchRecordOptions: async () =>
    apiFetch<PaymentRecordOptions>(ADMIN_FINANCE_PAYMENTS_API.options, {
      method: 'GET',
      dataSchema: paymentRecordOptionsSchema,
    }),
  recordPayment: async (payload: RecordPaymentPayload, idempotencyKey: string) =>
    apiFetch<z.infer<typeof recordPaymentResponseSchema>>(ADMIN_FINANCE_PAYMENTS_API.paymentsBase, {
      method: 'POST',
      headers: { 'Idempotency-Key': idempotencyKey },
      body: JSON.stringify(payload),
      dataSchema: recordPaymentResponseSchema,
    }),
  refundPayment: async (paymentId: string, payload: RefundPaymentPayload, idempotencyKey: string) =>
    apiFetch<z.infer<typeof refundPaymentResponseSchema>>(ADMIN_FINANCE_PAYMENTS_API.refund(paymentId), {
      method: 'POST',
      headers: { 'Idempotency-Key': idempotencyKey },
      body: JSON.stringify(payload),
      dataSchema: refundPaymentResponseSchema,
    }),
  fetchSummary: async (branchId?: string, range?: string, dateRange?: { startDate?: string; endDate?: string }) => {
    const params = new URLSearchParams();
    if (branchId) params.set('branchId', branchId);
    if (range) params.set('range', range);
    if (dateRange?.startDate) params.set('startDate', dateRange.startDate);
    if (dateRange?.endDate) params.set('endDate', dateRange.endDate);
    const suffix = params.toString() ? `?${params.toString()}` : '';
    return apiFetch<FinanceSummary>(`${ADMIN_FINANCE_PAYMENTS_API.summary}${suffix}`, { method: 'GET', dataSchema: financeSummarySchema });
  },
};
