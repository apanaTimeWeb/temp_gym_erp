// RESPONSIBILITY: Semantic badge and highlight token classes for Admin sidebar groups and items (hex-free).

export interface AdminNavColorSpec {
  iconClass: string;
  badgeBgClass: string;
  activeBadgeClass: string;
  activeRowClass: string;
  activeBorderClass: string;
}

export const DEFAULT_ADMIN_NAV_COLOR: AdminNavColorSpec = {
  iconClass: 'text-primary-text',
  badgeBgClass: 'bg-primary-subtle border-border',
  activeBadgeClass: 'bg-primary text-on-primary border-border-focus shadow-card',
  activeRowClass: 'bg-surface-highlight',
  activeBorderClass: 'border-border-focus',
};

export const ADMIN_NAV_GROUP_COLORS: Record<string, AdminNavColorSpec> = {
  overview: {
    iconClass: 'text-primary-text',
    badgeBgClass: 'bg-primary-subtle border-border',
    activeBadgeClass: 'bg-primary text-on-primary border-border-focus shadow-card',
    activeRowClass: 'bg-surface-highlight',
    activeBorderClass: 'border-border-focus',
  },
  operations: {
    iconClass: 'text-success-text',
    badgeBgClass: 'bg-success-bg border-border',
    activeBadgeClass: 'bg-success text-on-success border-border shadow-card',
    activeRowClass: 'bg-surface-highlight',
    activeBorderClass: 'border-success',
  },
  financeBilling: {
    iconClass: 'text-warning-text',
    badgeBgClass: 'bg-warning-bg border-border',
    activeBadgeClass: 'bg-warning text-on-warning border-border shadow-card',
    activeRowClass: 'bg-surface-highlight',
    activeBorderClass: 'border-warning',
  },
  people: {
    iconClass: 'text-info-text',
    badgeBgClass: 'bg-info-bg border-border',
    activeBadgeClass: 'bg-info text-on-info border-border shadow-card',
    activeRowClass: 'bg-surface-highlight',
    activeBorderClass: 'border-info',
  },
  communication: {
    iconClass: 'text-purple-text',
    badgeBgClass: 'bg-purple-bg border-border',
    activeBadgeClass: 'bg-purple-bg text-purple-text border-border shadow-card',
    activeRowClass: 'bg-surface-highlight',
    activeBorderClass: 'border-border-focus',
  },
  accessControl: {
    iconClass: 'text-danger-text',
    badgeBgClass: 'bg-danger-bg border-border',
    activeBadgeClass: 'bg-danger text-on-danger border-border shadow-card',
    activeRowClass: 'bg-surface-highlight',
    activeBorderClass: 'border-danger',
  },
  insights: {
    iconClass: 'text-purple-text',
    badgeBgClass: 'bg-purple-bg border-border',
    activeBadgeClass: 'bg-purple-bg text-purple-text border-border shadow-card',
    activeRowClass: 'bg-surface-highlight',
    activeBorderClass: 'border-border-focus',
  },
  system: {
    iconClass: 'text-pay-bank-text',
    badgeBgClass: 'bg-pay-bank-bg border-border',
    activeBadgeClass: 'bg-pay-bank-bg text-pay-bank-text border-border shadow-card',
    activeRowClass: 'bg-surface-highlight',
    activeBorderClass: 'border-info',
  },
};

export const ADMIN_NAV_ITEM_COLORS: Record<string, AdminNavColorSpec> = {
  dashboard: ADMIN_NAV_GROUP_COLORS.overview,
  members: {
    iconClass: 'text-pay-cash-text',
    badgeBgClass: 'bg-pay-cash-bg border-border',
    activeBadgeClass: 'bg-success text-on-success border-border shadow-card',
    activeRowClass: 'bg-surface-highlight',
    activeBorderClass: 'border-success',
  },
  attendance: {
    iconClass: 'text-pay-bank-text',
    badgeBgClass: 'bg-pay-bank-bg border-border',
    activeBadgeClass: 'bg-info text-on-info border-border shadow-card',
    activeRowClass: 'bg-surface-highlight',
    activeBorderClass: 'border-info',
  },
  sales: ADMIN_NAV_GROUP_COLORS.overview,
  gyms: {
    iconClass: 'text-pay-upi-text',
    badgeBgClass: 'bg-pay-upi-bg border-border',
    activeBadgeClass: 'bg-info text-on-info border-border shadow-card',
    activeRowClass: 'bg-surface-highlight',
    activeBorderClass: 'border-info',
  },
  billing: ADMIN_NAV_GROUP_COLORS.financeBilling,
  finance: ADMIN_NAV_GROUP_COLORS.financeBilling,
  hr: ADMIN_NAV_GROUP_COLORS.people,
  communication: ADMIN_NAV_GROUP_COLORS.communication,
  security: ADMIN_NAV_GROUP_COLORS.accessControl,
  reports: ADMIN_NAV_GROUP_COLORS.insights,
  dataExport: {
    iconClass: 'text-success-text',
    badgeBgClass: 'bg-success-bg border-border',
    activeBadgeClass: 'bg-success text-on-success border-border shadow-card',
    activeRowClass: 'bg-surface-highlight',
    activeBorderClass: 'border-success',
  },
  settings: ADMIN_NAV_GROUP_COLORS.system,
};
