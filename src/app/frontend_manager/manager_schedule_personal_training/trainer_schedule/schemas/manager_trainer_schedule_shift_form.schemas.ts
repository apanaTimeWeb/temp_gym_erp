// RESPONSIBILITY: Defines validation rules and DTO length limits for adding and editing trainer shifts.
import { z } from 'zod';

const MAX_LOCATION_LENGTH = 120;
const MAX_NOTES_LENGTH = 500;

export const managerScheduleShiftFormSchema = z
  .object({
    trainerId: z.string().trim().min(1, 'Trainer is required'),
    day: z.string().trim().min(1, 'Day is required'),
    startTime: z.string().trim().min(1, 'Start time is required'),
    endTime: z.string().trim().min(1, 'End time is required'),
    status: z.string().trim().min(1, 'Status is required'),
    notes: z.string().max(MAX_NOTES_LENGTH).optional(),
    location: z.string().max(MAX_LOCATION_LENGTH).optional(),
    substituteTrainerId: z.string().optional(),
  })
  .refine((value) => value.startTime < value.endTime, {
    path: ['endTime'],
    message: 'End time must be after start time',
  });
