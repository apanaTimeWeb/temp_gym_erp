// RESPONSIBILITY: Zod v4 response schema validating /api/v1/member/bookings payload.
import { z } from 'zod';

export const memberBookingsPayloadSchema = z.object({
  sessions: z.array(
    z.object({
      id: z.string(),
      scheduledAt: z.string(),
      durationMinutes: z.number(),
      status: z.string(),
      trainerName: z.string(),
      notes: z.string().nullable().optional(),
    }),
  ),
  ptAssignments: z.array(
    z.object({
      id: z.string(),
      trainerName: z.string(),
      status: z.string(),
      totalSessions: z.number(),
      completedSessions: z.number(),
      remainingSessions: z.number(),
      startDate: z.string().nullable().optional(),
      endDate: z.string().nullable().optional(),
    }),
  ),
  dietPlans: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      goal: z.string().nullable(),
      calories_target: z.number().nullable(),
      start_date: z.string(),
      end_date: z.string().nullable().optional(),
    }),
  ),
  workoutPlans: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      goal: z.string().nullable(),
      level: z.string().nullable(),
      start_date: z.string(),
      end_date: z.string().nullable().optional(),
    }),
  ),
});
