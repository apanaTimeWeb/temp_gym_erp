// RESPONSIBILITY: Complete 8-state PII-masked mock scenario catalog for finance-payments tests (Rules 35, 109, 118).
// FLOW: Unit/contract specs -> deterministic offline fixtures (zero production imports, zero raw PII).

import { HttpStatus } from '@nestjs/common';

import {
  PaymentMethod,
  PaymentStatus,
} from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-repositories/payment.entity';

import type {
  PaymentsListData,
  RawPaymentRow,
} from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-types/admin-finance-payments.types';

export const FIXTURE_GYM_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
export const FIXTURE_BRANCH_ID = '11111111-1111-4111-8111-111111111111';
export const FIXTURE_MEMBER_ID = '22222222-2222-4222-8222-222222222221';
export const FIXTURE_PAYMENT_ID = '33333333-3333-4333-8333-333333333331';
export const FIXTURE_JOURNAL_ID = '44444444-4444-4444-8444-444444444441';

export const MOCK_RAW_PAYMENT_ROW: RawPaymentRow = {
  id: FIXTURE_PAYMENT_ID,
  branch_id: FIXTURE_BRANCH_ID,
  member_id: FIXTURE_MEMBER_ID,
  amount_minor: 590000,
  fee_minor: 5000,
  gst_amount_minor: 90000,
  tax_rate_bps: 1800,
  discount_minor: 50000,
  currency: 'INR',
  method: PaymentMethod.UPI,
  status: PaymentStatus.PAID,
  reference_code: 'REF-UPI-1001',
  invoice_number: 'INV-2026-1001',
  receipt_number: 'RCP-2026-1001',
  coupon_code: 'WELCOME10',
  hsn_code: '999723',
  notes: 'Annual Gold membership renewal',
  paid_at: '2026-12-20T10:15:00.000Z',
  created_at: '2026-12-20T10:15:00.000Z',
  member_name: 'Rohit Mehta',
  member_email: 'rohit.mehta@example.com',
  member_phone: '+919876543210',
  plan_name: 'Gold Annual',
  refund_reason: null,
  reversal_journal_id: null,
};

export const MOCK_RAW_REFUNDED_PAYMENT_ROW: RawPaymentRow = {
  ...MOCK_RAW_PAYMENT_ROW,
  id: '33333333-3333-4333-8333-333333333332',
  method: PaymentMethod.BANK_TRANSFER,
  status: PaymentStatus.REFUNDED,
  invoice_number: 'INV-2026-1002',
  receipt_number: 'RCP-2026-1002',
  refund_reason: 'Duplicate charge reversed',
  reversal_journal_id: FIXTURE_JOURNAL_ID,
};

export const PAYMENTS_MOCK_SCENARIOS = {
  ACTIVE: {
    statusCode: HttpStatus.OK,
    success: true,
    data: {
      payments: [
        {
          id: FIXTURE_PAYMENT_ID,
          memberId: FIXTURE_MEMBER_ID,
          branchId: FIXTURE_BRANCH_ID,
          amount: 590000,
          amountMinor: 590000,
          feeMinor: 5000,
          gstAmount: 90000,
          gstAmountMinor: 90000,
          taxRateBps: 1800,
          taxRate: 18,
          discountApplied: 50000,
          discountMinor: 50000,
          currency: 'INR',
          method: PaymentMethod.UPI,
          paymentMode: PaymentMethod.UPI,
          type: 'PAYMENT',
          status: PaymentStatus.PAID,
          invoiceNo: 'INV-2026-1001',
          invoiceNumber: 'INV-2026-1001',
          receiptNumber: 'RCP-2026-1001',
          couponCode: 'WELCOME10',
          hsnCode: '999723',
          notes: 'Annual Gold membership renewal',
          paidAt: '2026-12-20T10:15:00.000Z',
          refundReason: null,
          reversalJournalId: null,
          member: {
            name: 'Rohit Mehta',
            email: 'r***@example.com',
            phone: '••••••3210',
            plan: { name: 'Gold Annual' },
          },
        },
      ],
      total: 1,
    } satisfies PaymentsListData,
  },
  EMPTY: { statusCode: HttpStatus.OK, success: true, data: { payments: [], total: 0 } satisfies PaymentsListData },
  UNAUTHORIZED: { statusCode: HttpStatus.UNAUTHORIZED, success: false, data: null, errorCode: 'PAYMENTS.AUTH.UNAUTHENTICATED' },
  FORBIDDEN: { statusCode: HttpStatus.FORBIDDEN, success: false, data: null, errorCode: 'COMMON.AUTH.FORBIDDEN' },
  NOT_FOUND: { statusCode: HttpStatus.NOT_FOUND, success: false, data: null, errorCode: 'PAYMENTS.MEMBER.NOT_FOUND' },
  VALIDATION_ERROR: { statusCode: HttpStatus.BAD_REQUEST, success: false, data: null, errorCode: 'PAYMENTS.ID.INVALID' },
  SERVER_500: { statusCode: HttpStatus.INTERNAL_SERVER_ERROR, success: false, data: null, errorCode: 'PAYMENTS.QUERY.FAILED' },
  TIMEOUT: { statusCode: HttpStatus.GATEWAY_TIMEOUT, success: false, data: null, errorCode: 'COMMON.TIMEOUT.REQUEST' },
} as const;
