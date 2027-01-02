// RESPONSIBILITY: Zod v4 response validation schemas for Member Dashboard endpoints.
// DATA FLOW: Used as apiFetch dataSchema boundary validator.

import { z } from 'zod';

export const memberDashboardDataSchema = z.object({
  member: z.object({
    id: z.string(),
    memberCode: z.string(),
    fullName: z.string(),
    email: z.string().nullable(),
    phone: z.string(),
    status: z.string(),
    branchName: z.string().nullable(),
    photoUrl: z.string().nullable(),
    currency: z.string(),
  }),
  activeSubscription: z
    .object({
      id: z.string(),
      planName: z.string(),
      startDate: z.string(),
      endDate: z.string(),
      status: z.string(),
      totalMinor: z.number(),
      paidMinor: z.number(),
      dueMinor: z.number(),
      currency: z.string(),
    })
    .nullable(),
  visitsThisMonth: z.number(),
  totalPaidMinor: z.number(),
  totalDueMinor: z.number(),
  unreadNotifications: z.number(),
});

export const memberQrCheckInDataSchema = z.object({
  alreadyCheckedIn: z.boolean(),
  id: z.string(),
  date: z.string(),
  status: z.string(),
  checkInAt: z.string().nullable(),
});
