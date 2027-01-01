// RESPONSIBILITY: Local durable domain event constants for referrals-rewards (Rules 49, 50).
// FLOW: manager-reports-referrals/referrals-rewards -> EVENT_REGISTRY.MANAGER -> OutboxRelayService.

/** Canonical 3-part DOMAIN.ENTITY.ACTION events emitted by referrals-rewards. */
export const MANAGER_REFERRALS_REWARDS_EVENTS = {
  CREATED: 'REFERRALS.REFERRAL.CREATED',
  REWARD_CLAIMED: 'REFERRALS.REWARD.CLAIMED',
} as const;

export type ManagerReferralsRewardsEventName =
  (typeof MANAGER_REFERRALS_REWARDS_EVENTS)[keyof typeof MANAGER_REFERRALS_REWARDS_EVENTS];
