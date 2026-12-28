// RESPONSIBILITY: Local durable domain event constants for trainer-schedule (Rules 49, 50).
// FLOW: manager-schedule-personal-training/trainer-schedule -> EVENT_REGISTRY.MANAGER -> OutboxRelayService.

/** Canonical 3-part DOMAIN.ENTITY.ACTION events emitted by trainer-schedule. */
export const MANAGER_TRAINER_SCHEDULE_EVENTS = {
  SHIFT_CREATED: 'SCHEDULE.SHIFT.CREATED',
  SHIFT_UPDATED: 'SCHEDULE.SHIFT.UPDATED',
  SHIFT_DELETED: 'SCHEDULE.SHIFT.DELETED',
} as const;

export type ManagerTrainerScheduleEventName =
  (typeof MANAGER_TRAINER_SCHEDULE_EVENTS)[keyof typeof MANAGER_TRAINER_SCHEDULE_EVENTS];
