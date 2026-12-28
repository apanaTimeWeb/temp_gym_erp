// RESPONSIBILITY: Owns local constants, enums, endpoints, events, and message keys for operations-leave-requests (Rules 0H, 49, 95).
// FLOW: Imported locally by operations-leave-requests controllers, services, repositories, DTOs, and tests (strict WET).

import { EVENT_REGISTRY } from '@/core/event-registry.constants';

export const TRAINER_LEAVE_TYPE_VALUES = [
  'Sick Leave',
  'Casual Leave',
  'Emergency',
  'Personal',
  'Other',
] as const;
export type TrainerLeaveTypeValue = (typeof TRAINER_LEAVE_TYPE_VALUES)[number];

export const TRAINER_LEAVE_WIRE_STATUS_VALUES = ['PENDING', 'APPROVED', 'REJECTED'] as const;
export type TrainerLeaveWireStatus = (typeof TRAINER_LEAVE_WIRE_STATUS_VALUES)[number];

export const TRAINER_LEAVE_DB_STATUS_VALUES = ['PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'] as const;
export type TrainerLeaveDbStatus = (typeof TRAINER_LEAVE_DB_STATUS_VALUES)[number];

export const TRAINER_LEAVE_AUDIT_ENTITY = 'trainer_leave_requests';
export const TRAINER_LEAVE_MIN_REASON_LEN = 5;
export const TRAINER_LEAVE_MAX_REASON_LEN = 300;
export const TRAINER_LEAVE_MAX_URL_LEN = 2048;
export const TRAINER_LEAVE_DEFAULT_PAGE = 1;
export const TRAINER_LEAVE_DEFAULT_LIMIT = 20;

export const TRAINER_LEAVE_ENDPOINTS = {
  CREATE: 'POST:/api/v1/trainer/trainer_schedule/leaves',
  WITHDRAW: 'DELETE:/api/v1/trainer/trainer_schedule/leaves/:id',
} as const;

export const TRAINER_LEAVE_EVENTS = {
  CREATED: EVENT_REGISTRY.TRAINER.LEAVES_CREATED,
  WITHDRAWN: EVENT_REGISTRY.TRAINER.LEAVES_WITHDRAWN,
} as const;

export const TRAINER_LEAVE_ERROR_CODES = {
  UNAUTHENTICATED: 'TRAINER_LEAVES.AUTH.UNAUTHENTICATED',
  STAFF_MISSING: 'TRAINER_LEAVES.STAFF.NOT_FOUND',
  INVALID_DATE_RANGE: 'TRAINER_LEAVES.DATE_RANGE.INVALID',
  DATE_OVERLAP: 'TRAINER_LEAVES.LEAVE.DATE_OVERLAP',
  LEAVE_NOT_FOUND: 'TRAINER_LEAVES.LEAVE.NOT_FOUND',
  FORBIDDEN_LEAVE: 'TRAINER_LEAVES.LEAVE.FORBIDDEN',
  CANNOT_WITHDRAW: 'TRAINER_LEAVES.LEAVE.CANNOT_WITHDRAW',
} as const;

export const TRAINER_LEAVE_MESSAGES = {
  LIST_FETCHED: 'Leave requests fetched successfully',
  CREATED: 'Leave request submitted successfully',
  WITHDRAWN: 'Leave request withdrawn successfully',
} as const;
