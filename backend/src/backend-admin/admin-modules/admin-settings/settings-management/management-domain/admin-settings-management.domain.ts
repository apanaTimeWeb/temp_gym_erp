// RESPONSIBILITY: Pure domain defaults, sanitization, and allowlist narrowing with zero ORM/Nest imports.
// FLOW: QueryService/Orchestrator/Mapper -> domain helpers -> sanitized JSONB state & schema defaults.

import { normalizeEmail, sanitizePlainText } from '@/core/utils/sanitization.utils';

import type { SettingsSectionKey } from '@/backend-admin/admin-modules/admin-settings/settings-management/management-constants/admin-settings-management.constants';
import type { AdminSettingsPayload } from '@/backend-admin/admin-modules/admin-settings/settings-management/management-types/admin-settings-management.types';

/** Builds empty/default settings structure matching schema defaults (zero fake gym identity or secrets). */
export function createDefaultAdminSettings(): AdminSettingsPayload {
  return {
    profile: {
      gymName: '',
      ownerName: '',
      phone: '',
      email: '',
      address: '',
      city: '',
      state: '',
      postalCode: '',
      gstNumber: '',
    },
    notifications: {
      sms: false,
      email: false,
      whatsapp: false,
      smsonJoin: false,
      emailonJoin: false,
      whatsapponJoin: false,
      smsonExpiry: false,
      emailonExpiry: false,
      whatsapponExpiry: false,
      smsonPayment: false,
      emailonPayment: false,
      whatsapponPayment: false,
      smsonAbsence: false,
      emailonAbsence: false,
      whatsapponAbsence: false,
      expiryReminderDays: 7,
      absenceThresholdDays: 3,
    },
    integration: {
      memberAppEnabled: false,
      qrCheckInEnabled: false,
      onlinePaymentsEnabled: false,
      dietPlanEnabled: false,
      workoutPlanEnabled: false,
      progressTrackingEnabled: false,
      pushNotificationsEnabled: false,
      appStoreLink: '',
      playStoreLink: '',
      apiKey: '',
      webhookUrl: '',
    },
    gst: {
      gstNumber: '',
      businessLegalName: '',
      taxRate: '18',
      stateCode: '27',
      hsnCode: '',
      showGstOnInvoice: true,
      taxInclusivePricing: false,
    },
    payment: {
      razorpayEnabled: false,
      razorpayKeyId: '',
      razorpayWebhookSecret: '',
      upiEnabled: false,
      upiId: '',
      cashEnabled: true,
      autoReceiptEnabled: true,
      receiptPrefix: '',
    },
    general: {
      timezone: 'Asia/Kolkata',
      language: 'en',
      dateFormat: 'DD/MM/YYYY',
      sessionTimeoutMinutes: 60,
      dataRetentionMonths: 24,
      autoBackup: false,
      backupFrequency: 'daily',
      maintenanceMode: false,
      twoFactorAuth: false,
    },
  };
}

/** Sanitizes free-text inputs and normalizes email/GST/receiptPrefix before persistence (Rule 46). */
export function sanitizeSectionPatch(
  sectionKey: SettingsSectionKey,
  patch: Record<string, unknown>,
): Record<string, unknown> {
  const sanitized: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined) continue;
    if (typeof value !== 'string') {
      sanitized[key] = value;
    } else if (key === 'apiKey' || key === 'razorpayWebhookSecret') {
      sanitized[key] = value.trim();
    } else if (sectionKey === 'profile' && key === 'email') {
      sanitized[key] = normalizeEmail(value);
    } else if (key === 'gstNumber' || key === 'receiptPrefix') {
      sanitized[key] = sanitizePlainText(value).toUpperCase();
    } else {
      sanitized[key] = sanitizePlainText(value);
    }
  }
  return sanitized;
}

/** Narrows an untrusted JSONB string against an approved allowlist with safe fallback. */
export function pickAllowed<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : fallback;
}
