// RESPONSIBILITY: Semantic token descriptors for Trainer sidebar icon badges and group accents.

export interface TrainerNavColorSpec {
  iconColor: string;
  bg: string;
  activeBg: string;
  activeShadow: string;
}

export const DEFAULT_TRAINER_NAV_COLOR: TrainerNavColorSpec = {
  iconColor: 'var(--trainer-nav-default-color)',
  bg: 'var(--trainer-nav-default-bg)',
  activeBg: 'var(--trainer-nav-default-active-bg)',
  activeShadow: 'var(--trainer-nav-default-shadow)',
};

export const TRAINER_NAV_GROUP_COLORS: Record<string, TrainerNavColorSpec> = {
  TEXT_NAV_OVERVIEW: {
    iconColor: 'var(--trainer-nav-group-overview-color)',
    bg: 'var(--trainer-nav-group-overview-bg)',
    activeBg: 'var(--trainer-nav-group-overview-active-bg)',
    activeShadow: 'var(--trainer-nav-group-overview-shadow)',
  },
  TEXT_NAV_MEMBERS: {
    iconColor: 'var(--trainer-nav-group-members-color)',
    bg: 'var(--trainer-nav-group-members-bg)',
    activeBg: 'var(--trainer-nav-group-members-active-bg)',
    activeShadow: 'var(--trainer-nav-group-members-shadow)',
  },
  TEXT_NAV_COACHING: {
    iconColor: 'var(--trainer-nav-group-coaching-color)',
    bg: 'var(--trainer-nav-group-coaching-bg)',
    activeBg: 'var(--trainer-nav-group-coaching-active-bg)',
    activeShadow: 'var(--trainer-nav-group-coaching-shadow)',
  },
  TEXT_NAV_OPERATIONS: {
    iconColor: 'var(--trainer-nav-group-operations-color)',
    bg: 'var(--trainer-nav-group-operations-bg)',
    activeBg: 'var(--trainer-nav-group-operations-active-bg)',
    activeShadow: 'var(--trainer-nav-group-operations-shadow)',
  },
  TEXT_NAV_EARNINGS_DOMAIN: {
    iconColor: 'var(--trainer-nav-group-earnings-color)',
    bg: 'var(--trainer-nav-group-earnings-bg)',
    activeBg: 'var(--trainer-nav-group-earnings-active-bg)',
    activeShadow: 'var(--trainer-nav-group-earnings-shadow)',
  },
  TEXT_NAV_ACCOUNT: {
    iconColor: 'var(--trainer-nav-group-account-color)',
    bg: 'var(--trainer-nav-group-account-bg)',
    activeBg: 'var(--trainer-nav-group-account-active-bg)',
    activeShadow: 'var(--trainer-nav-group-account-shadow)',
  },
};

export const TRAINER_NAV_ITEM_COLORS: Record<string, TrainerNavColorSpec> = {
  TEXT_NAV_DASHBOARD: {
    iconColor: 'var(--trainer-nav-item-dashboard-color)',
    bg: 'var(--trainer-nav-item-dashboard-bg)',
    activeBg: 'var(--trainer-nav-item-dashboard-active-bg)',
    activeShadow: 'var(--trainer-nav-item-dashboard-shadow)',
  },
  TEXT_NAV_MY_MEMBERS: {
    iconColor: 'var(--trainer-nav-item-members-color)',
    bg: 'var(--trainer-nav-item-members-bg)',
    activeBg: 'var(--trainer-nav-item-members-active-bg)',
    activeShadow: 'var(--trainer-nav-item-members-shadow)',
  },
  NAV_MEMBER_NOTES: {
    iconColor: 'var(--trainer-nav-item-notes-color)',
    bg: 'var(--trainer-nav-item-notes-bg)',
    activeBg: 'var(--trainer-nav-item-notes-active-bg)',
    activeShadow: 'var(--trainer-nav-item-notes-shadow)',
  },
  TEXT_NAV_WORKOUT_EXERCISES: {
    iconColor: 'var(--trainer-nav-item-workouts-color)',
    bg: 'var(--trainer-nav-item-workouts-bg)',
    activeBg: 'var(--trainer-nav-item-workouts-active-bg)',
    activeShadow: 'var(--trainer-nav-item-workouts-shadow)',
  },
  NAV_COACHING_EXERCISES: {
    iconColor: 'var(--trainer-nav-item-exercises-color)',
    bg: 'var(--trainer-nav-item-exercises-bg)',
    activeBg: 'var(--trainer-nav-item-exercises-active-bg)',
    activeShadow: 'var(--trainer-nav-item-exercises-shadow)',
  },
  TEXT_NAV_DIET_LIBRARY: {
    iconColor: 'var(--trainer-nav-item-diet-color)',
    bg: 'var(--trainer-nav-item-diet-bg)',
    activeBg: 'var(--trainer-nav-item-diet-active-bg)',
    activeShadow: 'var(--trainer-nav-item-diet-shadow)',
  },
  TEXT_NAV_SESSIONS: {
    iconColor: 'var(--trainer-nav-item-sessions-color)',
    bg: 'var(--trainer-nav-item-sessions-bg)',
    activeBg: 'var(--trainer-nav-item-sessions-active-bg)',
    activeShadow: 'var(--trainer-nav-item-sessions-shadow)',
  },
  TEXT_NAV_PROGRESS_TRACKING: {
    iconColor: 'var(--trainer-nav-item-progress-color)',
    bg: 'var(--trainer-nav-item-progress-bg)',
    activeBg: 'var(--trainer-nav-item-progress-active-bg)',
    activeShadow: 'var(--trainer-nav-item-progress-shadow)',
  },
  NAV_COACHING_COMPARISON: {
    iconColor: 'var(--trainer-nav-item-comparison-color)',
    bg: 'var(--trainer-nav-item-comparison-bg)',
    activeBg: 'var(--trainer-nav-item-comparison-active-bg)',
    activeShadow: 'var(--trainer-nav-item-comparison-shadow)',
  },
  TEXT_NAV_ATTENDANCE: {
    iconColor: 'var(--trainer-nav-item-attendance-color)',
    bg: 'var(--trainer-nav-item-attendance-bg)',
    activeBg: 'var(--trainer-nav-item-attendance-active-bg)',
    activeShadow: 'var(--trainer-nav-item-attendance-shadow)',
  },
  NAV_OPERATIONS_SELF_ATTENDANCE: {
    iconColor: 'var(--trainer-nav-item-self-attendance-color)',
    bg: 'var(--trainer-nav-item-self-attendance-bg)',
    activeBg: 'var(--trainer-nav-item-self-attendance-active-bg)',
    activeShadow: 'var(--trainer-nav-item-self-attendance-shadow)',
  },
  TEXT_NAV_SCHEDULE_LEAVES: {
    iconColor: 'var(--trainer-nav-item-schedule-color)',
    bg: 'var(--trainer-nav-item-schedule-bg)',
    activeBg: 'var(--trainer-nav-item-schedule-active-bg)',
    activeShadow: 'var(--trainer-nav-item-schedule-shadow)',
  },
  NAV_OPERATIONS_LEAVES: {
    iconColor: 'var(--trainer-nav-item-leaves-color)',
    bg: 'var(--trainer-nav-item-leaves-bg)',
    activeBg: 'var(--trainer-nav-item-leaves-active-bg)',
    activeShadow: 'var(--trainer-nav-item-leaves-shadow)',
  },
  TEXT_NAV_EARNINGS: {
    iconColor: 'var(--trainer-nav-item-earnings-color)',
    bg: 'var(--trainer-nav-item-earnings-bg)',
    activeBg: 'var(--trainer-nav-item-earnings-active-bg)',
    activeShadow: 'var(--trainer-nav-item-earnings-shadow)',
  },
  TEXT_NAV_NOTIFICATIONS: {
    iconColor: 'var(--trainer-nav-item-notifications-color)',
    bg: 'var(--trainer-nav-item-notifications-bg)',
    activeBg: 'var(--trainer-nav-item-notifications-active-bg)',
    activeShadow: 'var(--trainer-nav-item-notifications-shadow)',
  },
  TEXT_NAV_MY_PROFILE: {
    iconColor: 'var(--trainer-nav-item-profile-color)',
    bg: 'var(--trainer-nav-item-profile-bg)',
    activeBg: 'var(--trainer-nav-item-profile-active-bg)',
    activeShadow: 'var(--trainer-nav-item-profile-shadow)',
  },
  NAV_ACCOUNT_SECURITY: {
    iconColor: 'var(--trainer-nav-item-security-color)',
    bg: 'var(--trainer-nav-item-security-bg)',
    activeBg: 'var(--trainer-nav-item-security-active-bg)',
    activeShadow: 'var(--trainer-nav-item-security-shadow)',
  },
};
