// RESPONSIBILITY: Runtime-validate only the response contract owned by this business report leaf.
import { z } from 'zod';
export const reportDateRangeSchema = z.union([z.literal('this_month'), z.literal('last_month'), z.literal('last_3_months'), z.literal('last_6_months'), z.literal('this_year'), z.literal('custom')]);
export const payrollSummaryRowSchema = z.object({
    gymId: z.string(),
    gymName: z.string(),
    currency: z.string().length(3).optional(),
    totalStaff: z.number().int().nonnegative(),
    totalPayroll: z.number().int(),
    totalPayrollMinor: z.string().optional(),
    paid: z.number().int(),
    paidMinor: z.string().optional(),
    pending: z.number().int(),
    pendingMinor: z.string().optional(),
    advances: z.number().int(),
    advancesMinor: z.string().optional()
});
export const reportPayrollDataSchema = z.object({
  payrollSummary: z.array(payrollSummaryRowSchema),
});
