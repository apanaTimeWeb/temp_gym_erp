// RESPONSIBILITY: Defines validation rules and DTO length limits for adding and editing trainer shifts.
import { z } from 'zod';

import {
  SCHEDULE_SHIFT_STATUS_VALUES,
  SHIFT_DAYS,
} from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/constants/manager_trainer_schedule_shared.constants';

const MAX_LOCATION_LENGTH = 120;
const MAX_NOTES_LENGTH = 500;
const TIME_HHMM_PATTERN = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;

export const managerScheduleShiftFormSchema = z
  .object({
    trainerId: z.string().trim().min(1, 'Trainer is required'),
    day: z.enum(SHIFT_DAYS),
    startTime: z.string().trim().regex(TIME_HHMM_PATTERN, 'Start time must use HH:MM (24-hour)'),
    endTime: z.string().trim().regex(TIME_HHMM_PATTERN, 'End time must use HH:MM (24-hour)'),
    status: z.enum(SCHEDULE_SHIFT_STATUS_VALUES),
    notes: z.string().max(MAX_NOTES_LENGTH).optional(),
    location: z.string().max(MAX_LOCATION_LENGTH).optional(),
    substituteTrainerId: z.string().optional(),
  })
  .refine((value) => value.startTime < value.endTime, {
    path: ['endTime'],
    message: 'End time must be after start time',
  })
  .refine(
    (value) => !value.substituteTrainerId?.trim() || value.substituteTrainerId.trim() !== value.trainerId.trim(),
    {
      path: ['substituteTrainerId'],
      message: 'A trainer cannot substitute for themselves',
    },
  );
