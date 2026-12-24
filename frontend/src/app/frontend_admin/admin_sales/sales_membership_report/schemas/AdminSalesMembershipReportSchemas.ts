// RESPONSIBILITY: Runtime response validation for the Sales membership-report endpoint only.
import { z } from 'zod';

export const membershipReportItemSchema = z.object({
  id: z.number().optional(),
  planId: z.string().uuid().optional(),
  name: z.string().optional(),
  currencyCode: z.string().length(3).optional(),
  totalMembers: z.number().int().nonnegative().optional(),
  activeMembers: z.number().int().nonnegative().optional(),
  revenue: z.number().int().nonnegative().optional(),
  revenueMinor: z.string().optional(),
  plan: z.string().optional(),
  receivable: z.number().int().nonnegative().optional(),
  receivableMinor: z.string().optional(),
  received: z.number().int().nonnegative().optional(),
  receivedMinor: z.string().optional(),
  remaining: z.number().int().nonnegative().optional(),
  remainingMinor: z.string().optional(),
  refund: z.number().int().nonnegative().optional(),
  refundMinor: z.string().optional(),
  refundAttributed: z.boolean().optional(),
  referralSource: z.string().optional(),
  couponCode: z.string().optional(),
  renewalCount: z.number().int().nonnegative().optional(),
});

export const membershipTotalsSchema = z.object({
  currencyCode: z.string().length(3).optional(),
  activeCount: z.number().int().nonnegative().optional(),
  revenue: z.number().int().nonnegative().optional(),
  revenueMinor: z.string().optional(),
  totalReceivable: z.number().int().nonnegative().optional(),
  totalReceivableMinor: z.string().optional(),
  totalReceived: z.number().int().nonnegative().optional(),
  totalReceivedMinor: z.string().optional(),
  remaining: z.number().int().nonnegative().optional(),
  remainingMinor: z.string().optional(),
  refunds: z.number().int().nonnegative().optional(),
  refundsMinor: z.string().optional(),
  unattributedRefundsMinor: z.string().optional(),
  refundAttributedByPlan: z.boolean().optional(),
});
