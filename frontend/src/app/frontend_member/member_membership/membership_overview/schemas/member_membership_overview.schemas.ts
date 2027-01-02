// RESPONSIBILITY: Zod v4 response schema validating /api/v1/member/membership payload.
import { z } from 'zod';

export const memberMembershipListSchema = z.array(
  z.object({
    id: z.string(),
    planName: z.string(),
    startDate: z.string(),
    endDate: z.string(),
    status: z.string(),
    totalMinor: z.number(),
    paidMinor: z.number(),
    dueMinor: z.number(),
    currency: z.string(),
    freezeFrom: z.string().nullable().optional(),
    freezeUntil: z.string().nullable().optional(),
  }),
);
