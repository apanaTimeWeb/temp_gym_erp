// RESPONSIBILITY: Runtime-validate only the response contract owned by this business report leaf.
import { z } from 'zod';
export const reportDateRangeSchema = z.union([z.literal('this_month'), z.literal('last_month'), z.literal('last_3_months'), z.literal('last_6_months'), z.literal('this_year'), z.literal('custom')]);
export const pnLRowSchema = z.object({
    gymId: z.string(),
    gymName: z.string(),
    currency: z.string().length(3).optional(),
    revenue: z.number().int(),
    revenueMinor: z.string().optional(),
    membershipRevenue: z.number().int(),
    membershipRevenueMinor: z.string().optional(),
    storeRevenue: z.number().int(),
    storeRevenueMinor: z.string().optional(),
    totalExpenses: z.number().int(),
    totalExpensesMinor: z.string().optional(),
    staffCost: z.number().int(),
    staffCostMinor: z.string().optional(),
    operationalCost: z.number().int(),
    operationalCostMinor: z.string().optional(),
    netProfit: z.number().int(),
    netProfitMinor: z.string().optional(),
    profitMargin: z.number().min(-100).max(100)
});
export const reportPnLDataSchema = z.object({
    pnlSummary: z.array(pnLRowSchema),
    kpis: z.object({
        currency: z.string().length(3).optional(),
        totalRevenue: z.number().int(),
        totalRevenueMinor: z.string().optional(),
        totalExpenses: z.number().int(),
        totalExpensesMinor: z.string().optional(),
        netProfit: z.number().int(),
        netProfitMinor: z.string().optional(),
        totalPayroll: z.number().int(),
        totalPayrollMinor: z.string().optional()
    })
});
