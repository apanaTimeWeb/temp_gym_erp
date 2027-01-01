// RESPONSIBILITY: Runtime schemas for the two Sales Overview response payloads.
import { z } from 'zod';
export const overviewDataPointSchema = z.object({
  date: z.string(),
  revenue: z.number().int().nonnegative(),
  revenueMinor: z.string().optional(),
  currency: z.string().length(3).optional(),
  hasMixedCurrencies: z.boolean().optional(),
  currencyTotals: z.record(z.string(), z.string()).optional(),
  newMembers: z.number().int().nonnegative(),
});
export const referralDataPointSchema = z.object({
  source: z.string(),
  sourceCode: z.string().optional(),
  revenue: z.number().int().nonnegative(),
  revenueMinor: z.string().optional(),
  currency: z.string().length(3).optional(),
  hasMixedCurrencies: z.boolean().optional(),
  transactionCount: z.number().int().nonnegative().optional(),
});
