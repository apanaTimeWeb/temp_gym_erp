// RESPONSIBILITY: Declares local constants, error codes, i18n keys, events, and messages for member-account/account-overview (Rules 6, 50, 107).
// FLOW: Shared strictly within account-overview sub-module.

/** Local domain event names registered in src/core/event-registry.constants.ts (Rule 50). */
export const MEMBER_ACCOUNT_OVERVIEW_EVENTS = {
  ATTENDANCE_QR_CHECKED_IN: 'MEMBER.ATTENDANCE.QR_CHECKED_IN',
  PROFILE_UPDATED: 'MEMBER.PROFILE.UPDATED',
} as const;

/** Stable machine-readable DOMAIN.ENTITY.REASON error codes (Rule 64). */
export const MEMBER_ACCOUNT_OVERVIEW_ERROR_CODES = {
  PROFILE_NOT_FOUND: 'MEMBER_PORTAL.PROFILE.NOT_FOUND',
} as const;

/** Co-located i18n lookup keys (Rule 107). */
export const MEMBER_ACCOUNT_OVERVIEW_I18N_KEYS = {
  PROFILE_NOT_FOUND: 'member-account-overview.errors.profileNotFound',
  DASHBOARD_LOADED: 'member-account-overview.messages.dashboardLoaded',
  MEMBERSHIPS_LOADED: 'member-account-overview.messages.membershipsLoaded',
  ATTENDANCE_LOADED: 'member-account-overview.messages.attendanceLoaded',
  CHECKIN_PROCESSED: 'member-account-overview.messages.checkInProcessed',
  BOOKINGS_LOADED: 'member-account-overview.messages.bookingsLoaded',
  PAYMENTS_LOADED: 'member-account-overview.messages.paymentsLoaded',
  PROFILE_LOADED: 'member-account-overview.messages.profileLoaded',
  PROFILE_UPDATED: 'member-account-overview.messages.profileUpdated',
} as const;

/** Safe localized default response messages. */
export const MEMBER_ACCOUNT_OVERVIEW_MESSAGES = {
  DASHBOARD_LOADED: 'Dashboard loaded.',
  MEMBERSHIPS_LOADED: 'Memberships loaded.',
  ATTENDANCE_LOADED: 'Attendance loaded.',
  CHECKIN_PROCESSED: 'Check-in processed.',
  BOOKINGS_LOADED: 'Bookings and plans loaded.',
  PAYMENTS_LOADED: 'Payments loaded.',
  PROFILE_LOADED: 'Profile loaded.',
  PROFILE_UPDATED: 'Profile updated.',
} as const;

/** Operational defaults & query limits. */
export const MEMBER_ACCOUNT_OVERVIEW_LIMITS = {
  DEFAULT_TIMEZONE: 'Asia/Kolkata',
  MEMBERSHIPS_MAX: 50,
  ATTENDANCE_MAX: 100,
  SESSIONS_MAX: 50,
  PT_ASSIGNMENTS_MAX: 20,
  PLANS_MAX: 20,
  PAYMENTS_MAX: 100,
} as const;
