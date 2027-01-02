// RESPONSIBILITY: Zod v4 response schema validating /api/v1/member/payments payload.
import { z } from 'zod';

export const memberPaymentsListSchema = z.array(
  z.object({
    id: z.string(),
    amountMinor: z.number(),
    gstMinor: z.number(),
    discountMinor: z.number().optional(),
    currency: z.string(),
    method: z.string(),
    status: z.string(),
    invoiceNumber: z.string().nullable().optional(),
    receiptNumber: z.string().nullable(),
    paidAt: z.string(),
    notes: z.string().nullable().optional(),
  }),
);
