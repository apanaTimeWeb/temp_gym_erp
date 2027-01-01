// RESPONSIBILITY: Defines Zod response & form schemas with DTO maxLength bounds for business_settings.
import { z } from 'zod';

import {
  MANAGER_BUSINESS_SETTINGS_NOTIFICATION_CHANNEL_VALUES,
  MANAGER_BUSINESS_SETTINGS_NOTIFICATION_TEMPLATE_TYPE_VALUES,
  MANAGER_BUSINESS_SETTINGS_WEEKDAY_VALUES,
} from '@/app/frontend_manager/manager_dashboard/business_settings/constants/manager_business_settings.constants';

export const SETTINGS_GYM_NAME_MAX = 120;
export const SETTINGS_ADDRESS_MAX = 240;
export const SETTINGS_CITY_STATE_MAX = 100;
export const SETTINGS_PINCODE_MAX = 20;
export const SETTINGS_PHONE_MAX = 32;
export const SETTINGS_EMAIL_MAX = 254;
export const SETTINGS_WEBSITE_MAX = 255;
export const SETTINGS_GSTIN_MAX = 32;
export const SETTINGS_TEMPLATE_SUBJECT_MAX = 160;
export const SETTINGS_TEMPLATE_BODY_MAX = 2000;

export const managerSettingsPreferencesSchema = z.object({
  language: z.string(),
  timezone: z.string(),
  pushNotificationsEnabled: z.boolean(),
  emailDailyReports: z.boolean(),
});

export const gymProfileSchema = z.object({
  gymName: z.string(),
  logoUrl: z.string().optional(),
  address: z.string(),
  city: z.string(),
  state: z.string(),
  pincode: z.string(),
  phone: z.string(),
  email: z.string(),
  website: z.string().optional(),
  gstin: z.string().optional(),
});

export const operatingHoursDaySchema = z.object({
  day: z.enum(MANAGER_BUSINESS_SETTINGS_WEEKDAY_VALUES),
  isOpen: z.boolean(),
  openTime: z.string(),
  closeTime: z.string(),
});

export const operatingHoursSchema = z.array(operatingHoursDaySchema);

export const membershipSettingsSchema = z.object({
  gracePeriodDays: z.number().min(0),
  autoSuspendOnExpiry: z.boolean(),
  autoSuspendAfterDays: z.number().min(0),
  allowFreeze: z.boolean(),
  maxFreezeDaysPerYear: z.number().min(0),
  reminderDaysBefore: z.number().min(0),
});

export const notificationTemplateSchema = z.object({
  id: z.string(),
  type: z.enum(MANAGER_BUSINESS_SETTINGS_NOTIFICATION_TEMPLATE_TYPE_VALUES),
  channel: z.enum(MANAGER_BUSINESS_SETTINGS_NOTIFICATION_CHANNEL_VALUES),
  subject: z.string().optional(),
  body: z.string(),
  variables: z.array(z.string()),
  isActive: z.boolean(),
  updatedAt: z.string(),
});

export const managerAllSettingsSchema = z.object({
  preferences: managerSettingsPreferencesSchema,
  gymProfile: gymProfileSchema,
  operatingHours: operatingHoursSchema,
  membershipSettings: membershipSettingsSchema,
  notificationTemplates: z.array(notificationTemplateSchema),
});

export const managerBusinessSettingsFormSchema = managerAllSettingsSchema.extend({
  gymProfile: gymProfileSchema.extend({
    gymName: z.string().trim().min(1).max(SETTINGS_GYM_NAME_MAX),
    address: z.string().trim().min(1).max(SETTINGS_ADDRESS_MAX),
    city: z.string().trim().min(1).max(SETTINGS_CITY_STATE_MAX),
    state: z.string().trim().min(1).max(SETTINGS_CITY_STATE_MAX),
    pincode: z.string().trim().min(4).max(SETTINGS_PINCODE_MAX),
    phone: z.string().trim().min(7).max(SETTINGS_PHONE_MAX),
    email: z.string().trim().email().max(SETTINGS_EMAIL_MAX),
    website: z.string().max(SETTINGS_WEBSITE_MAX).optional(),
    gstin: z.string().max(SETTINGS_GSTIN_MAX).optional(),
  }),
  membershipSettings: z.object({
    gracePeriodDays: z.number().int().min(0).max(365),
    autoSuspendOnExpiry: z.boolean(),
    autoSuspendAfterDays: z.number().int().min(0).max(365),
    allowFreeze: z.boolean(),
    maxFreezeDaysPerYear: z.number().int().min(0).max(365),
    reminderDaysBefore: z.number().int().min(0).max(365),
  }),
  notificationTemplates: z.array(
    notificationTemplateSchema.extend({
      subject: z.string().max(SETTINGS_TEMPLATE_SUBJECT_MAX).optional(),
      body: z.string().trim().min(1).max(SETTINGS_TEMPLATE_BODY_MAX),
    }),
  ),
});
