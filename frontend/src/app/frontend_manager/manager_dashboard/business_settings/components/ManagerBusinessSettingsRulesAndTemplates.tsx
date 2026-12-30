// RESPONSIBILITY: Renders Membership Rules and Notification Templates tabs inside Manager Business Settings.
'use client';

import { MessageSquare, Sliders } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Controller, type Control, type FieldErrors, type UseFormRegister } from 'react-hook-form';

import { MANAGER_BUSINESS_SETTINGS_NOTIFICATION_CHANNEL_VALUES } from '@/app/frontend_manager/manager_dashboard/business_settings/constants/manager_business_settings.constants';
import {
  SETTINGS_TEMPLATE_BODY_MAX,
  SETTINGS_TEMPLATE_SUBJECT_MAX,
} from '@/app/frontend_manager/manager_dashboard/business_settings/schemas/manager_business_settings.schemas';
import type {
  ManagerAllSettings,
  ManagerAllSettingsInput,
  SettingsTab,
} from '@/app/frontend_manager/manager_dashboard/business_settings/types/manager_business_settings.types';

const TEMPLATE_TYPE_LABEL_KEYS = {
  renewal_reminder: 'TEXT_TPL_RENEWAL_REMINDER',
  payment_receipt: 'TEXT_TPL_PAYMENT_RECEIPT',
  welcome_message: 'TEXT_TPL_WELCOME_MESSAGE',
  expiry_alert: 'TEXT_TPL_EXPIRY_ALERT',
  payment_due: 'TEXT_TPL_PAYMENT_DUE',
} as const;

const CHANNEL_LABEL_KEYS = {
  whatsapp: 'TEXT_CHANNEL_WHATSAPP',
  email: 'TEXT_CHANNEL_EMAIL',
  both: 'TEXT_CHANNEL_BOTH',
} as const;

const MEMBERSHIP_NUMBER_FIELDS = [
  { key: 'gracePeriodDays', id: 'membership-grace-period', labelKey: 'TEXT_GRACE_PERIOD_DAYS', testId: 'manager_settings-input-grace-period-days' },
  { key: 'autoSuspendAfterDays', id: 'membership-auto-suspend-days', labelKey: 'TEXT_AUTO_SUSPEND_AFTER_DAYS', testId: 'manager_settings-input-auto-suspend-after-days' },
  { key: 'maxFreezeDaysPerYear', id: 'membership-max-freeze-days', labelKey: 'TEXT_MAX_FREEZE_DAYS', testId: 'manager_settings-input-max-freeze-days' },
  { key: 'reminderDaysBefore', id: 'membership-reminder-days', labelKey: 'TEXT_REMINDER_DAYS_BEFORE', testId: 'manager_settings-input-reminder-days-before' },
] as const;

interface ManagerBusinessSettingsRulesAndTemplatesProps {
  activeTab: SettingsTab;
  settings: ManagerAllSettings | null;
  control: Control<ManagerAllSettingsInput>;
  register: UseFormRegister<ManagerAllSettingsInput>;
  errors: FieldErrors<ManagerAllSettingsInput>;
}

export default function ManagerBusinessSettingsRulesAndTemplates({
  activeTab,
  settings,
  control,
  register,
  errors,
}: ManagerBusinessSettingsRulesAndTemplatesProps) {
  const t = useTranslations('MANAGER_BUSINESS_SETTINGS');

  if (activeTab === 'membership_settings') {
    return (
      <section data-testid="manager_settings-managersettingsmain-tabpanel-membership" id="manager-settings-panel-membership_settings" role="tabpanel" aria-labelledby="manager-settings-tab-membership_settings" className="space-y-5 rounded-xl border border-border bg-card p-5 sm:p-6">
        <div className="flex items-center gap-2 border-b border-border pb-3">
          <Sliders size={18} strokeWidth={2} className="text-primary-text" aria-hidden="true" />
          <h2 className="text-base font-semibold text-text-primary">{t('TEXT_MEMBERSHIP_RULES_TITLE')}</h2>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          {MEMBERSHIP_NUMBER_FIELDS.map(({ key, id, labelKey, testId }) => {
            const fieldError = errors.membershipSettings?.[key]?.message;
            return (
              <div key={key}>
                <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-text-secondary">{t(labelKey)}</label>
                <input
                  id={id}
                  type="number"
                  min={0}
                  max={365}
                  step={1}
                  {...register(`membershipSettings.${key}`, { valueAsNumber: true })}
                  aria-invalid={Boolean(fieldError)}
                  aria-describedby={fieldError ? `${id}-error` : undefined}
                  className="min-h-11 w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                  data-testid={testId}
                />
                {fieldError && (
                  <p id={`${id}-error`} role="alert" className="mt-1 text-xs text-danger-text">
                    {String(fieldError)}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Controller
            name="membershipSettings.autoSuspendOnExpiry"
            control={control}
            render={({ field }) => (
              <label className="flex min-h-11 items-center justify-between gap-4 rounded-xl border border-border bg-input p-3 cursor-pointer">
                <span className="text-sm font-medium text-text-primary">{t('TEXT_AUTO_SUSPEND_ON_EXPIRY')}</span>
                <input
                  type="checkbox"
                  checked={Boolean(field.value)}
                  onChange={field.onChange}
                  className="h-4 w-4 rounded border-border text-primary focus-visible:ring-2 focus-visible:ring-focus-ring"
                  data-testid="manager_settings-input-auto-suspend-on-expiry"
                />
              </label>
            )}
          />
          <Controller
            name="membershipSettings.allowFreeze"
            control={control}
            render={({ field }) => (
              <label className="flex min-h-11 items-center justify-between gap-4 rounded-xl border border-border bg-input p-3 cursor-pointer">
                <span className="text-sm font-medium text-text-primary">{t('TEXT_ALLOW_FREEZE')}</span>
                <input
                  type="checkbox"
                  checked={Boolean(field.value)}
                  onChange={field.onChange}
                  className="h-4 w-4 rounded border-border text-primary focus-visible:ring-2 focus-visible:ring-focus-ring"
                  data-testid="manager_settings-input-allow-freeze"
                />
              </label>
            )}
          />
        </div>
      </section>
    );
  }

  if (activeTab === 'notification_templates') {
    return (
      <section data-testid="manager_settings-managersettingsmain-tabpanel-templates" id="manager-settings-panel-notification_templates" role="tabpanel" aria-labelledby="manager-settings-tab-notification_templates" className="space-y-5 rounded-xl border border-border bg-card p-5 sm:p-6">
        <div className="flex items-center gap-2 border-b border-border pb-3">
          <MessageSquare size={18} strokeWidth={2} className="text-primary-text" aria-hidden="true" />
          <h2 className="text-base font-semibold text-text-primary">{t('TEXT_NOTIFICATION_TEMPLATES_TITLE')}</h2>
        </div>

        <div className="space-y-4">
          {(settings?.notificationTemplates ?? []).length === 0 && (
            <p className="rounded-xl border border-border bg-input p-6 text-center text-sm text-text-secondary" data-testid="manager_settings-templates-empty">
              {t('TEXT_NOTIFICATION_TEMPLATES_EMPTY')}
            </p>
          )}
          {(settings?.notificationTemplates ?? []).map((tpl, index) => {
            const templateLabel = tpl.type in TEMPLATE_TYPE_LABEL_KEYS ? t(TEMPLATE_TYPE_LABEL_KEYS[tpl.type as keyof typeof TEMPLATE_TYPE_LABEL_KEYS]) : tpl.type.replaceAll('_', ' ');
            const subjectError = errors.notificationTemplates?.[index]?.subject?.message;
            const bodyError = errors.notificationTemplates?.[index]?.body?.message;
            return (
            <div key={tpl.id} className="space-y-3 rounded-xl border border-border bg-input p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-sm font-semibold text-text-primary">{templateLabel}</span>
                <div className="flex flex-wrap items-center gap-4">
                  <label className="flex items-center gap-2 text-xs text-text-secondary">
                    <span>{t('TEXT_TEMPLATE_CHANNEL')}</span>
                    <select
                      {...register(`notificationTemplates.${index}.channel`)}
                      className="min-h-11 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                      data-testid={`manager_settings-template-channel-${index}`}
                    >
                      {MANAGER_BUSINESS_SETTINGS_NOTIFICATION_CHANNEL_VALUES.map((channel) => (
                        <option key={channel} value={channel}>
                          {channel in CHANNEL_LABEL_KEYS ? t(CHANNEL_LABEL_KEYS[channel]) : channel}
                        </option>
                      ))}
                    </select>
                  </label>
                  <Controller
                    name={`notificationTemplates.${index}.isActive`}
                    control={control}
                    render={({ field }) => (
                      <label className="min-h-11 flex items-center gap-2 text-xs font-medium text-text-primary cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(field.value)}
                          onChange={field.onChange}
                          className="h-4 w-4 rounded border-border text-primary focus-visible:ring-2 focus-visible:ring-focus-ring"
                          data-testid={`manager_settings-template-active-${index}`}
                        />
                        <span>{t('TEXT_TEMPLATE_ACTIVE')}</span>
                      </label>
                    )}
                  />
                </div>
              </div>

              {tpl.subject !== undefined && (
                <div>
                  <label htmlFor={`template-subject-${index}`} className="mb-1 block text-xs font-medium text-text-secondary">{t('TEXT_TEMPLATE_SUBJECT')}</label>
                  <input
                    id={`template-subject-${index}`}
                    maxLength={SETTINGS_TEMPLATE_SUBJECT_MAX}
                    {...register(`notificationTemplates.${index}.subject`)}
                    aria-invalid={Boolean(subjectError)}
                    aria-describedby={subjectError ? `template-subject-error-${index}` : undefined}
                    className="min-h-11 w-full rounded-lg border border-border bg-card px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                  />
                  {subjectError && (
                    <p id={`template-subject-error-${index}`} role="alert" className="mt-1 text-xs text-danger-text">
                      {String(subjectError)}
                    </p>
                  )}
                </div>
              )}

              <div>
                <label htmlFor={`template-body-${index}`} className="mb-1 block text-xs font-medium text-text-secondary">{t('TEXT_TEMPLATE_BODY')}</label>
                <textarea
                  id={`template-body-${index}`}
                  rows={3}
                  maxLength={SETTINGS_TEMPLATE_BODY_MAX}
                  {...register(`notificationTemplates.${index}.body`)}
                  aria-invalid={Boolean(bodyError)}
                  aria-describedby={bodyError ? `template-body-error-${index}` : undefined}
                  className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                  data-testid={`manager_settings-template-body-${index}`}
                />
                {bodyError && (
                  <p id={`template-body-error-${index}`} role="alert" className="mt-1 text-xs text-danger-text">
                    {String(bodyError)}
                  </p>
                )}
              </div>

              {tpl.variables.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 text-xs text-text-secondary">
                  <span>{t('TEXT_TEMPLATE_VARIABLES')}:</span>
                  {tpl.variables.map((v) => (
                    <code key={v} className="rounded bg-card px-1.5 py-0.5 border border-border text-text-primary">{v}</code>
                  ))}
                </div>
              )}
            </div>
            );
          })}
        </div>
      </section>
    );
  }

  return null;
}
