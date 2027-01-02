// RESPONSIBILITY: Zod v4 response schemas for Member Attendance endpoints.
import { z } from 'zod';

export const memberAttendanceListSchema = z.array(
  z.object({
    id: z.string(),
    date: z.string(),
    status: z.string(),
    checkInAt: z.string().nullable(),
    checkOutAt: z.string().nullable(),
    method: z.string(),
    sessionType: z.string().optional(),
  }),
);

export const memberAttendanceCheckInSchema = z.object({
  alreadyCheckedIn: z.boolean(),
  id: z.string(),
  date: z.string(),
  status: z.string(),
  checkInAt: z.string().nullable(),
});
