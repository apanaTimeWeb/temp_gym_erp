// RESPONSIBILITY: Complete 8-state mock scenario catalog for finance-expenses tests (Rules 17, 109, 118).
// FLOW: Unit/contract specs -> deterministic offline fixtures (zero production imports, zero unsafe URLs).

import { HttpStatus } from '@nestjs/common';

import {
  ExpensePaymentMode,
  ExpenseStatus,
} from '@/backend-admin/admin-modules/admin-finance/finance-expenses/expenses-repositories/expense.entity';

import type {
  ExpensesListData,
  RawExpenseRow,
} from '@/backend-admin/admin-modules/admin-finance/finance-expenses/expenses-types/admin-finance-expenses.types';

export const FIXTURE_GYM_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
export const FIXTURE_BRANCH_ID = '11111111-1111-4111-8111-111111111111';
export const FIXTURE_EXPENSE_ID = '55555555-5555-4555-8555-555555555551';
export const FIXTURE_ADMIN_USER_ID = '99999999-9999-4999-8999-999999999999';

export const MOCK_RAW_EXPENSE_ROW: RawExpenseRow = {
  id: FIXTURE_EXPENSE_ID,
  branch_id: FIXTURE_BRANCH_ID,
  branch_name: 'Main Branch',
  category: 'Rent',
  title: 'December Branch Rent',
  amount_minor: 8500000,
  tax_amount_minor: 1530000,
  currency: 'INR',
  expense_date: '2026-12-01',
  status: ExpenseStatus.APPROVED,
  approved_by_user_id: FIXTURE_ADMIN_USER_ID,
  recorded_by_user_id: FIXTURE_ADMIN_USER_ID,
  recorded_by_name: 'Branch Admin',
  payment_mode: ExpensePaymentMode.BANK_TRANSFER,
  vendor: 'Metro Realty LLP',
  bill_number: 'BILL-2026-1201',
  receipt_url: 'https://storage.example.com/receipts/bill-1201.pdf',
  notes: 'Monthly leased floor rent',
};

export const MOCK_RAW_UNSAFE_EXPENSE_ROW: RawExpenseRow = {
  ...MOCK_RAW_EXPENSE_ROW,
  id: '55555555-5555-4555-8555-555555555552',
  status: ExpenseStatus.PENDING,
  approved_by_user_id: null,
  bill_number: 'BILL-2026-1202',
  receipt_url: 'javascript:alert(1)',
};

export const EXPENSES_MOCK_SCENARIOS = {
  ACTIVE: {
    statusCode: HttpStatus.OK,
    success: true,
    data: {
      expenses: [
        {
          id: FIXTURE_EXPENSE_ID,
          title: 'December Branch Rent',
          amount: 8500000,
          amountMinor: 8500000,
          taxAmount: 1530000,
          taxAmountMinor: 1530000,
          currency: 'INR',
          category: 'RENT',
          branchId: FIXTURE_BRANCH_ID,
          branchName: 'Main Branch',
          date: '2026-12-01',
          notes: 'Monthly leased floor rent',
          recordedBy: 'Branch Admin',
          recordedByUserId: FIXTURE_ADMIN_USER_ID,
          vendor: 'Metro Realty LLP',
          billNumber: 'BILL-2026-1201',
          approvedBy: FIXTURE_ADMIN_USER_ID,
          receiptUrl: 'https://storage.example.com/receipts/bill-1201.pdf',
          paymentMode: ExpensePaymentMode.BANK_TRANSFER,
          status: ExpenseStatus.APPROVED,
        },
      ],
      total: 1,
      totalAmount: 8500000,
      totalAmountMinor: '8500000',
      approvedTotalAmountMinor: '8500000',
      currency: 'INR',
      hasMixedCurrencies: false,
    } satisfies ExpensesListData,
  },
  EMPTY: {
    statusCode: HttpStatus.OK,
    success: true,
    data: {
      expenses: [],
      total: 0,
      totalAmount: 0,
      totalAmountMinor: '0',
      approvedTotalAmountMinor: '0',
      currency: 'INR',
      hasMixedCurrencies: false,
    } satisfies ExpensesListData,
  },
  UNAUTHORIZED: { statusCode: HttpStatus.UNAUTHORIZED, success: false, data: null, errorCode: 'EXPENSES.AUTH.UNAUTHENTICATED' },
  FORBIDDEN: { statusCode: HttpStatus.FORBIDDEN, success: false, data: null, errorCode: 'COMMON.AUTH.FORBIDDEN' },
  NOT_FOUND: { statusCode: HttpStatus.NOT_FOUND, success: false, data: null, errorCode: 'EXPENSES.BRANCH.NOT_FOUND' },
  VALIDATION_ERROR: { statusCode: HttpStatus.BAD_REQUEST, success: false, data: null, errorCode: 'EXPENSES.ID.INVALID' },
  SERVER_500: { statusCode: HttpStatus.INTERNAL_SERVER_ERROR, success: false, data: null, errorCode: 'EXPENSES.QUERY.FAILED' },
  TIMEOUT: { statusCode: HttpStatus.GATEWAY_TIMEOUT, success: false, data: null, errorCode: 'COMMON.TIMEOUT.REQUEST' },
} as const;
