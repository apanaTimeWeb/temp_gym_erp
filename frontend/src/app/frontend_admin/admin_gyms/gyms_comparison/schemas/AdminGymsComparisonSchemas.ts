// RESPONSIBILITY: Runtime Zod boundary schemas for gyms_comparison API payloads.
// DATA FLOW: Live API JSON -> Zod validation -> typed ComparisonBranch[] in hooks/views.

import { z } from 'zod';

export const comparisonBranchSchema = z.object({
  id: z.string(),
  name: z.string(),
  branchCode: z.string(),
  location: z.string(),
  status: z.string(),
  revenue: z.number(),
  revenueMinor: z.string().optional(),
  expenses: z.number(),
  expensesMinor: z.string().optional(),
  approvedExpensesMinor: z.string().optional(),
  paidPayrollMinor: z.string().optional(),
  netProfit: z.number().optional(),
  netProfitMinor: z.string().optional(),
  studentsCount: z.number().nonnegative(),
  staffCount: z.number().nonnegative(),
  equipmentCount: z.number().nonnegative(),
  equipmentCountAvailable: z.boolean().optional(),
  currentOccupancy: z.number().nonnegative(),
  maxCapacity: z.number().nonnegative(),
  openingTime: z.string().nullable().optional(),
  closingTime: z.string().nullable().optional(),
  currencyCode: z.string().length(3).optional(),
});

export const comparisonBranchListSchema = z.array(comparisonBranchSchema);
