// RESPONSIBILITY: Renders Membership Rules and Notification Templates tabs inside Manager Business Settings.
'use client';

import { MessageSquare, Sliders } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Controller, type Control, type UseFormRegister } from 'react-hook-form';

import { MANAGER_BUSINESS_SETTINGS_NOTIFICATION_CHANNEL_VALUES } from '@/app/frontend_manager/manager_dashboard/business_settings/constants/manager_business_settings.constants';
import type {
  ManagerAllSettings,
  ManagerAllSettingsInput,
  SettingsTab,
} from '@/app/frontend_manager/manager_dashboard/business_settings/types/manager_business_settings.types';

interface ManagerBusinessSettingsRulesAndTemplatesProps {
  activeTab: SettingsTab;
  settings: ManagerAllSettings | null;
  control: Control<ManagerAllSettingsInput>;
  register: UseFormRegister<ManagerAllSettingsInput>;
}

export default function ManagerBusinessSettingsRulesAndTemplates({
  activeTab,
  settings,
  control,
  register,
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
          <div>
            <label htmlFor="membership-grace-period" className="mb-1.5 block text-sm font-medium text-text-secondary">{t('TEXT_GRACE_PERIOD_DAYS')}</label>
            <input
              id="membership-grace-period"
              type="number"
              min={0}
              {...register('membershipSettings.gracePeriodDays', { valueAsNumber: true })}
              className="min-h-11 w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              data-testid="manager_settings-input-grace-period-days"
            />
          </div>
          <div>
            <label htmlFor="membership-auto-suspend-days" className="mb-1.5 block text-sm font-medium text-text-secondary">{t('TEXT_AUTO_SUSPEND_AFTER_DAYS')}</label>
            <input
              id="membership-auto-suspend-days"
              type="number"
              min={0}
              {...register('membershipSettings.autoSuspendAfterDays', { valueAsNumber: true })}
              className="min-h-11 w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              data-testid="manager_settings-input-auto-suspend-after-days"
            />
          </div>
          <div>
            <label htmlFor="membership-max-freeze-days" className="mb-1.5 block text-sm font-medium text-text-secondary">{t('TEXT_MAX_FREEZE_DAYS')}</label>
            <input
              id="membership-max-freeze-days"
              type="number"
              min={0}
              {...register('membershipSettings.maxFreezeDaysPerYear', { valueAsNumber: true })}
              className="min-h-11 w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              data-testid="manager_settings-input-max-freeze-days"
            />
          </div>
          <div>
            <label htmlFor="membership-reminder-days" className="mb-1.5 block text-sm font-medium text-text-secondary">{t('TEXT_REMINDER_DAYS_BEFORE')}</label>
            <input
              id="membership-reminder-days"
              type="number"
              min={0}
              {...register('membershipSettings.reminderDaysBefore', { valueAsNumber: true })}
              className="min-h-11 w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              data-testid="manager_settings-input-reminder-days-before"
            />
          </div>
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
          {(settings?.notificationTemplates ?? []).map((tpl, index) => (
            <div key={tpl.id} className="space-y-3 rounded-xl border border-border bg-input p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-sm font-semibold capitalize text-text-primary">{tpl.type.replaceAll('_', ' ')}</span>
                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-2 text-xs text-text-secondary">
                    <span>{t('TEXT_TEMPLATE_CHANNEL')}</span>
                    <select
                      {...register(`notificationTemplates.${index}.channel`)}
                      className="min-h-11 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                      data-testid={`manager_settings-template-channel-${index}`}
                    >
                      {MANAGER_BUSINESS_SETTINGS_NOTIFICATION_CHANNEL_VALUES.map((channel) => (
                        <option key={channel} value={channel}>{channel}</option>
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
                    {...register(`notificationTemplates.${index}.subject`)}
                    className="min-h-11 w-full rounded-lg border border-border bg-card px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                  />
                </div>
              )}

              <div>
                <label htmlFor={`template-body-${index}`} className="mb-1 block text-xs font-medium text-text-secondary">{t('TEXT_TEMPLATE_BODY')}</label>
                <textarea
                  id={`template-body-${index}`}
                  rows={3}
                  {...register(`notificationTemplates.${index}.body`)}
                  className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                  data-testid={`manager_settings-template-body-${index}`}
                />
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
          ))}
        </div>
      </section>
    );
  }

  return null;
}
