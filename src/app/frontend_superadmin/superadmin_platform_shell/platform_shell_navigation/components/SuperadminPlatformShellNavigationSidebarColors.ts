// RESPONSIBILITY: Semantic badge, text, and active-link Tailwind token classes for Superadmin sidebar groups and items.

export interface SuperadminNavColorSpec {
  badgeClasses: string;
  activeBadgeClasses: string;
  textClasses: string;
  activeLinkClasses: string;
}

const PRIMARY_SPEC: SuperadminNavColorSpec = {
  badgeClasses: 'border border-border bg-primary-subtle text-primary-text',
  activeBadgeClasses: 'border border-border-focus bg-primary-subtle text-primary-text shadow-card',
  textClasses: 'text-primary-text',
  activeLinkClasses: 'border-border-focus bg-primary-subtle text-text-primary shadow-card',
};

const INFO_SPEC: SuperadminNavColorSpec = {
  badgeClasses: 'border border-info-border bg-info-bg text-info-text',
  activeBadgeClasses: 'border border-info-border bg-info-bg text-info-text shadow-card',
  textClasses: 'text-info-text',
  activeLinkClasses: 'border-info-border bg-info-bg text-text-primary shadow-card',
};

const SUCCESS_SPEC: SuperadminNavColorSpec = {
  badgeClasses: 'border border-success-border bg-success-bg text-success-text',
  activeBadgeClasses: 'border border-success-border bg-success-bg text-success-text shadow-card',
  textClasses: 'text-success-text',
  activeLinkClasses: 'border-success-border bg-success-bg text-text-primary shadow-card',
};

const WARNING_SPEC: SuperadminNavColorSpec = {
  badgeClasses: 'border border-warning-border bg-warning-bg text-warning-text',
  activeBadgeClasses: 'border border-warning-border bg-warning-bg text-warning-text shadow-card',
  textClasses: 'text-warning-text',
  activeLinkClasses: 'border-warning-border bg-warning-bg text-text-primary shadow-card',
};

const DANGER_SPEC: SuperadminNavColorSpec = {
  badgeClasses: 'border border-danger-border bg-danger-bg text-danger-text',
  activeBadgeClasses: 'border border-danger-border bg-danger-bg text-danger-text shadow-card',
  textClasses: 'text-danger-text',
  activeLinkClasses: 'border-danger-border bg-danger-bg text-text-primary shadow-card',
};

export const DEFAULT_SUPERADMIN_NAV_COLOR: SuperadminNavColorSpec = PRIMARY_SPEC;

export const SUPERADMIN_NAV_GROUP_COLORS: Record<string, SuperadminNavColorSpec> = {
  'navigation.groups.overview': PRIMARY_SPEC,
  'navigation.groups.tenant_management': SUCCESS_SPEC,
  'navigation.groups.communication': INFO_SPEC,
  'navigation.groups.platform': WARNING_SPEC,
  'navigation.groups.account': PRIMARY_SPEC,
};

export const SUPERADMIN_NAV_ITEM_COLORS: Record<string, SuperadminNavColorSpec> = {
  'navigation.items.dashboard': PRIMARY_SPEC,
  'navigation.items.analytics': INFO_SPEC,
  'navigation.items.gyms': SUCCESS_SPEC,
  'navigation.items.billing': WARNING_SPEC,
  'navigation.items.affiliates': SUCCESS_SPEC,
  'navigation.items.team': INFO_SPEC,
  'navigation.items.communication': INFO_SPEC,
  'navigation.items.support': DANGER_SPEC,
  'navigation.items.audit_compliance': WARNING_SPEC,
  'navigation.items.platform_configuration': PRIMARY_SPEC,
  'navigation.items.system_ops': INFO_SPEC,
  'navigation.items.account': PRIMARY_SPEC,
};
