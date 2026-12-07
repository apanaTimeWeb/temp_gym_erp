/** Route header metadata is derived from the role-owned navigation registry; all titles use locale keys. */
import { SUPERADMIN_NAV_GROUPS } from '@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_navigation/constants/superadmin_platform_shell_navigation_config.constants';
import { SUPERADMIN_SAAS_BILLING_NAVIGATION_ITEMS } from '@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_navigation/constants/superadmin_platform_shell_navigation_saa_s_billing.constants';

export interface SuperadminRouteHeaderConfig {
  titleKey: string;
  subtitleKey: string;
}

const SIDEBAR_HEADERS = SUPERADMIN_NAV_GROUPS.flatMap((group) => group.items.map((item) => ({ prefix: item.href, config: { titleKey: item.labelKey, subtitleKey: 'ui.superadmin_workspace_subtitle' } })));
const PRIMARY_SIDEBAR_PREFIXES = new Set(SIDEBAR_HEADERS.map(({ prefix }) => prefix));
const BILLING_HEADERS = SUPERADMIN_SAAS_BILLING_NAVIGATION_ITEMS
  .filter((item) => !PRIMARY_SIDEBAR_PREFIXES.has(item.href))
  .map((item) => ({ prefix: item.href, config: { titleKey: `navigation.${item.nameKey}`, subtitleKey: 'ui.superadmin_workspace_subtitle' } }));

const LEAF_ROUTE_HEADERS: ReadonlyArray<{ prefix: string; config: SuperadminRouteHeaderConfig }> = [
  { prefix: '/frontend_superadmin/superadmin_analytics/analytics_reports_center', config: { titleKey: 'navigation.items.reports', subtitleKey: 'ui.superadmin_workspace_subtitle' } },
  { prefix: '/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations', config: { titleKey: 'navigation.items.reports_cancellations', subtitleKey: 'ui.superadmin_workspace_subtitle' } },
  { prefix: '/frontend_superadmin/superadmin_analytics/analytics_reports_health', config: { titleKey: 'navigation.items.reports_health', subtitleKey: 'ui.superadmin_workspace_subtitle' } },
  { prefix: '/frontend_superadmin/superadmin_affiliates/affiliates_payout_history', config: { titleKey: 'navigation.items.payout_history', subtitleKey: 'ui.superadmin_workspace_subtitle' } },
  { prefix: '/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns', config: { titleKey: 'navigation.items.broadcasts', subtitleKey: 'ui.superadmin_workspace_subtitle' } },
  { prefix: '/frontend_superadmin/superadmin_communication/communication_messaging_center', config: { titleKey: 'navigation.items.messaging', subtitleKey: 'ui.superadmin_workspace_subtitle' } },
  { prefix: '/frontend_superadmin/superadmin_communication/communication_notifications', config: { titleKey: 'navigation.items.notifications', subtitleKey: 'ui.superadmin_workspace_subtitle' } },
  { prefix: '/frontend_superadmin/superadmin_audit_compliance/audit_compliance_dashboard', config: { titleKey: 'navigation.items.compliance', subtitleKey: 'ui.superadmin_workspace_subtitle' } },
  { prefix: '/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview', config: { titleKey: 'navigation.items.global_audit', subtitleKey: 'ui.superadmin_workspace_subtitle' } },
  { prefix: '/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management', config: { titleKey: 'navigation.items.features', subtitleKey: 'ui.superadmin_workspace_subtitle' } },
  { prefix: '/frontend_superadmin/superadmin_platform_configuration/platform_configuration_integrations_management', config: { titleKey: 'navigation.items.integrations', subtitleKey: 'ui.superadmin_workspace_subtitle' } },
  { prefix: '/frontend_superadmin/superadmin_platform_configuration/platform_configuration_release_notes', config: { titleKey: 'navigation.items.release_notes', subtitleKey: 'ui.superadmin_workspace_subtitle' } },
  { prefix: '/frontend_superadmin/superadmin_platform_configuration/platform_configuration_settings_general', config: { titleKey: 'navigation.items.settings', subtitleKey: 'ui.superadmin_workspace_subtitle' } },
  { prefix: '/frontend_superadmin/superadmin_platform_configuration/platform_configuration_white_labeling_settings', config: { titleKey: 'navigation.items.white_labeling', subtitleKey: 'ui.superadmin_workspace_subtitle' } },
  { prefix: '/frontend_superadmin/superadmin_system_ops/system_ops_overview', config: { titleKey: 'navigation.items.system_ops_overview', subtitleKey: 'ui.superadmin_workspace_subtitle' } },
  { prefix: '/frontend_superadmin/superadmin_system_ops/system_ops_cache_management', config: { titleKey: 'navigation.items.cache_management', subtitleKey: 'ui.superadmin_workspace_subtitle' } },
  { prefix: '/frontend_superadmin/superadmin_system_ops/system_ops_infrastructure', config: { titleKey: 'navigation.items.infrastructure', subtitleKey: 'ui.superadmin_workspace_subtitle' } },
  { prefix: '/frontend_superadmin/superadmin_system_ops/system_ops_backups', config: { titleKey: 'navigation.items.backups', subtitleKey: 'ui.superadmin_workspace_subtitle' } },
  { prefix: '/frontend_superadmin/superadmin_system_ops/system_ops_jobs', config: { titleKey: 'navigation.items.jobs', subtitleKey: 'ui.superadmin_workspace_subtitle' } },
  { prefix: '/frontend_superadmin/superadmin_system_ops/system_ops_migrations', config: { titleKey: 'navigation.items.migrations', subtitleKey: 'ui.superadmin_workspace_subtitle' } },
  { prefix: '/frontend_superadmin/superadmin_account/account_profile_overview', config: { titleKey: 'navigation.items.profile', subtitleKey: 'ui.superadmin_workspace_subtitle' } },
  { prefix: '/frontend_superadmin/superadmin_account/account_security', config: { titleKey: 'navigation.items.security', subtitleKey: 'ui.superadmin_workspace_subtitle' } },
];

const ADMIN_ROUTE_HEADERS: ReadonlyArray<{ prefix: string; config: SuperadminRouteHeaderConfig }> = [...LEAF_ROUTE_HEADERS, ...BILLING_HEADERS, ...SIDEBAR_HEADERS].sort((left, right) => right.prefix.length - left.prefix.length);

export function getSuperadminRouteHeaderConfig(pathname: string): SuperadminRouteHeaderConfig {
  const match = ADMIN_ROUTE_HEADERS.find(({ prefix }) => pathname === prefix || pathname.startsWith(`${prefix}/`));
  return match?.config ?? { titleKey: 'ui.superadmin_fallback_title', subtitleKey: 'ui.superadmin_workspace_subtitle' };
}
