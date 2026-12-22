// RESPONSIBILITY: Defines Zod validation rules with DTO maxLength bounds, safe http(s) URL check, and localized message keys for expenses.
import { z } from 'zod';

import { EXPENSE_STATUS_VALUES } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/constants/manager_expense_register_and_reporting_shared.constants';

export const EXPENSE_TITLE_MAX = 160;
export const EXPENSE_REFERENCE_MAX = 80;
export const EXPENSE_VENDOR_MAX = 120;
export const EXPENSE_RECEIPT_URL_MAX = 512;
export const EXPENSE_NOTES_MAX = 1000;

function isSafeHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const managerExpensesFormSchema = z.object({
  title: z.string().trim().min(2, 'VAL_TITLE_REQ').max(EXPENSE_TITLE_MAX, 'VAL_TITLE_MAX'),
  category: z.string().trim().min(2, 'VAL_CATEGORY_REQ'),
  amount: z.number().finite().min(1, 'VAL_AMOUNT_MIN').max(1_000_000_000, 'VAL_AMOUNT_MAX'),
  date: z.string().date('VAL_DATE_REQ'),
  status: z.enum(EXPENSE_STATUS_VALUES),
  referenceNo: z.string().max(EXPENSE_REFERENCE_MAX, 'VAL_REFERENCE_MAX').optional(),
  notes: z.string().max(EXPENSE_NOTES_MAX, 'VAL_NOTES_MAX').optional(),
  receiptUrl: z
    .string()
    .max(EXPENSE_RECEIPT_URL_MAX, 'VAL_RECEIPT_URL_MAX')
    .refine((val) => val === '' || isSafeHttpUrl(val), 'VAL_RECEIPT_URL_INVALID')
    .optional(),
  vendorName: z.string().max(EXPENSE_VENDOR_MAX, 'VAL_VENDOR_MAX').optional(),
  paymentMode: z.enum(['Cash', 'UPI', 'Card', 'NetBanking', 'Cheque', 'Bank Transfer', 'Other']).optional(),
  taxAmount: z.number().finite().nonnegative().optional(),
});
