// RESPONSIBILITY: Semantic design-token class specs for the Manager sidebar icon badges and 15 domain accents (zero raw hex/rgba literals).

export interface ManagerNavColorSpec {
  textClass: string;
  badgeClass: string;
  activeBadgeClass: string;
  activeLinkClass: string;
}

const ACCENT_PRIMARY: ManagerNavColorSpec = {
  textClass: 'text-primary-text',
  badgeClass: 'border-primary/35 bg-primary-subtle text-primary-text',
  activeBadgeClass: 'border-primary bg-primary text-on-primary shadow-card',
  activeLinkClass: 'border-primary bg-primary-subtle text-text-primary shadow-card',
};

const ACCENT_INFO: ManagerNavColorSpec = {
  textClass: 'text-info-text',
  badgeClass: 'border-info/35 bg-info-bg text-info-text',
  activeBadgeClass: 'border-info bg-info text-on-info shadow-card',
  activeLinkClass: 'border-info bg-info-bg text-text-primary shadow-card',
};

const ACCENT_SUCCESS: ManagerNavColorSpec = {
  textClass: 'text-success-text',
  badgeClass: 'border-success/35 bg-success-bg text-success-text',
  activeBadgeClass: 'border-success bg-success text-on-success shadow-card',
  activeLinkClass: 'border-success bg-success-bg text-text-primary shadow-card',
};

const ACCENT_WARNING: ManagerNavColorSpec = {
  textClass: 'text-warning-text',
  badgeClass: 'border-warning/35 bg-warning-bg text-warning-text',
  activeBadgeClass: 'border-warning bg-warning text-on-warning shadow-card',
  activeLinkClass: 'border-warning bg-warning-bg text-text-primary shadow-card',
};

const ACCENT_DANGER: ManagerNavColorSpec = {
  textClass: 'text-danger-text',
  badgeClass: 'border-danger/35 bg-danger-bg text-danger-text',
  activeBadgeClass: 'border-danger bg-danger text-on-danger shadow-card',
  activeLinkClass: 'border-danger bg-danger-bg text-text-primary shadow-card',
};

const ACCENT_PURPLE: ManagerNavColorSpec = {
  textClass: 'text-purple-text',
  badgeClass: 'border-purple-text/35 bg-purple-bg text-purple-text',
  activeBadgeClass: 'border-purple-text bg-purple-bg text-purple-text shadow-card',
  activeLinkClass: 'border-purple-text bg-purple-bg text-text-primary shadow-card',
};

const ACCENT_UPI: ManagerNavColorSpec = {
  textClass: 'text-pay-upi-text',
  badgeClass: 'border-pay-upi-text/35 bg-pay-upi-bg text-pay-upi-text',
  activeBadgeClass: 'border-pay-upi-text bg-pay-upi-bg text-pay-upi-text shadow-card',
  activeLinkClass: 'border-pay-upi-text bg-pay-upi-bg text-text-primary shadow-card',
};

const ACCENT_CASH: ManagerNavColorSpec = {
  textClass: 'text-pay-cash-text',
  badgeClass: 'border-pay-cash-text/35 bg-pay-cash-bg text-pay-cash-text',
  activeBadgeClass: 'border-pay-cash-text bg-pay-cash-bg text-pay-cash-text shadow-card',
  activeLinkClass: 'border-pay-cash-text bg-pay-cash-bg text-text-primary shadow-card',
};

const ACCENT_BANK: ManagerNavColorSpec = {
  textClass: 'text-pay-bank-text',
  badgeClass: 'border-pay-bank-text/35 bg-pay-bank-bg text-pay-bank-text',
  activeBadgeClass: 'border-pay-bank-text bg-pay-bank-bg text-pay-bank-text shadow-card',
  activeLinkClass: 'border-pay-bank-text bg-pay-bank-bg text-text-primary shadow-card',
};

export const DEFAULT_MANAGER_NAV_COLOR: ManagerNavColorSpec = ACCENT_PRIMARY;

export const MANAGER_NAV_GROUP_COLORS: Record<string, ManagerNavColorSpec> = {
  NAV_DOMAIN_DASHBOARD: ACCENT_PRIMARY,
  NAV_DOMAIN_INQUIRIES_CRM: ACCENT_INFO,
  NAV_DOMAIN_MEMBERS: ACCENT_SUCCESS,
  NAV_DOMAIN_ATTENDANCE: ACCENT_BANK,
  NAV_DOMAIN_MEMBERSHIP_PLANS: ACCENT_PURPLE,
  NAV_DOMAIN_SALES_BILLING: ACCENT_WARNING,
  NAV_DOMAIN_FINANCE_EXPENSES: ACCENT_WARNING,
  NAV_DOMAIN_MAINTENANCE: ACCENT_PRIMARY,
  NAV_DOMAIN_GRIEVANCES: ACCENT_DANGER,
  NAV_DOMAIN_STAFF_HR: ACCENT_PURPLE,
  NAV_DOMAIN_SCHEDULE_PT: ACCENT_UPI,
  NAV_DOMAIN_WORKOUT_DIET_LIBRARY: ACCENT_SUCCESS,
  NAV_DOMAIN_COMMUNICATIONS: ACCENT_PURPLE,
  NAV_DOMAIN_REPORTS_REFERRALS: ACCENT_CASH,
  NAV_DOMAIN_HELP_SUPPORT: ACCENT_INFO,
};

export const MANAGER_NAV_ITEM_COLORS: Record<string, ManagerNavColorSpec> = {
  NAV_DOMAIN_DASHBOARD: ACCENT_PRIMARY,
  NAV_BUSINESS_SETTINGS: ACCENT_UPI,
  NAV_PROFILE_SECURITY: ACCENT_SUCCESS,
  NAV_DOMAIN_INQUIRIES_CRM: ACCENT_INFO,
  NAV_DOMAIN_MEMBERS: ACCENT_SUCCESS,
  NAV_ATTENDANCE_OVERVIEW: ACCENT_BANK,
  NAV_MEMBER_ATTENDANCE: ACCENT_INFO,
  NAV_TRAINER_ATTENDANCE: ACCENT_PURPLE,
  NAV_STAFF_ATTENDANCE: ACCENT_PURPLE,
  NAV_PLANS_CATALOG: ACCENT_PURPLE,
  NAV_PLANS_ACTIVATE: ACCENT_SUCCESS,
  NAV_PLANS_RENEW: ACCENT_INFO,
  NAV_PLANS_FREEZE: ACCENT_UPI,
  NAV_PLANS_EXPIRY: ACCENT_DANGER,
  NAV_SALES_OVERVIEW: ACCENT_WARNING,
  NAV_STORE_POS: ACCENT_PRIMARY,
  NAV_STORE_PRODUCTS: ACCENT_WARNING,
  NAV_STORE_ORDERS: ACCENT_PURPLE,
  NAV_FINANCE_SUMMARY: ACCENT_WARNING,
  NAV_EXPENSE_REGISTER: ACCENT_PRIMARY,
  NAV_DOMAIN_MAINTENANCE: ACCENT_PRIMARY,
  NAV_DOMAIN_GRIEVANCES: ACCENT_DANGER,
  NAV_STAFF_DIRECTORY: ACCENT_PURPLE,
  NAV_PAYROLL_LEDGER: ACCENT_WARNING,
  NAV_TRAINER_SCHEDULE: ACCENT_UPI,
  NAV_PT_ASSIGNMENTS: ACCENT_INFO,
  NAV_WORKOUT_PLANS: ACCENT_PRIMARY,
  NAV_ASSIGNED_WORKOUTS: ACCENT_DANGER,
  NAV_EXERCISE_LIBRARY: ACCENT_SUCCESS,
  NAV_DIET_LIBRARY: ACCENT_CASH,
  NAV_COMMUNICATIONS_COMPOSE: ACCENT_PURPLE,
  NAV_COMMUNICATIONS_HISTORY: ACCENT_INFO,
  NAV_COMMUNICATIONS_AUTOMATIONS: ACCENT_UPI,
  NAV_CHURN_RECOVERY: ACCENT_DANGER,
  NAV_REPORTS_OVERVIEW: ACCENT_CASH,
  NAV_REFERRALS_REWARDS: ACCENT_WARNING,
  NAV_DOMAIN_HELP_SUPPORT: ACCENT_INFO,
};
