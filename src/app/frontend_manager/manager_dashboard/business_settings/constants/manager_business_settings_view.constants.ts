import type { SettingsTab } from '@/app/frontend_manager/manager_dashboard/business_settings/types/manager_business_settings.types';
export const MANAGER_BUSINESS_SETTINGS_VIEW_IDS: readonly SettingsTab[] = [
  'region',
  'gym_profile',
  'operating_hours',
  'membership_settings',
  'notification_templates',
  'subscription',
];
export const MANAGER_BUSINESS_SETTINGS_DEFAULT_VIEW: SettingsTab = 'region';
