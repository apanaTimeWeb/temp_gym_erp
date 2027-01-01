// RESPONSIBILITY: Declares local durable event name constants for communications-churn-recovery (Rule 50).
// FLOW: churn-recovery-events -> aggregated into core/event-registry.constants.ts -> events_outbox.

/** Canonical 3-part DOMAIN.ENTITY.ACTION event names emitted by manager communications-churn-recovery. */
export const MANAGER_COMM_CHURN_RECOVERY_EVENTS = {
  WIN_BACK_REQUESTED: 'COMM.CHURN_RECOVERY.WIN_BACK_REQUESTED',
} as const;

export type ManagerCommChurnRecoveryEventName =
  (typeof MANAGER_COMM_CHURN_RECOVERY_EVENTS)[keyof typeof MANAGER_COMM_CHURN_RECOVERY_EVENTS];
