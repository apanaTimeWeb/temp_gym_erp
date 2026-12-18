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
  expenses: z.number(),
  studentsCount: z.number().nonnegative(),
  staffCount: z.number().nonnegative(),
  equipmentCount: z.number().nonnegative(),
  currentOccupancy: z.number().nonnegative(),
  maxCapacity: z.number().nonnegative(),
  openingTime: z.string().optional(),
  closingTime: z.string().optional(),
  currencyCode: z.string().optional(),
});

export const comparisonBranchListSchema = z.array(comparisonBranchSchema);
