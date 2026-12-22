// RESPONSIBILITY: Renders Region, Gym Profile, and Operating Hours tabs inside Manager Business Settings.
'use client';

import { Building, Clock, Globe } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Controller, type Control, type FieldErrors, type UseFormRegister } from 'react-hook-form';

import ManagerSearchableDropdown from '@/components/ui/manager_searchable_dropdown/ManagerSearchableDropdown';
import {
  MANAGER_BUSINESS_SETTINGS_LANGUAGE_OPTIONS,
  MANAGER_BUSINESS_SETTINGS_TIMEZONE_OPTIONS,
} from '@/app/frontend_manager/manager_dashboard/business_settings/constants/manager_business_settings.constants';
import {
  MANAGER_BUSINESS_SETTINGS_GYM_FIELD_LABEL_KEYS,
  MANAGER_BUSINESS_SETTINGS_GYM_FIELD_LABELS,
} from '@/app/frontend_manager/manager_dashboard/business_settings/constants/ManagerBusinessSettingsFieldLabels';
import {
  SETTINGS_ADDRESS_MAX,
  SETTINGS_CITY_STATE_MAX,
  SETTINGS_EMAIL_MAX,
  SETTINGS_GSTIN_MAX,
  SETTINGS_GYM_NAME_MAX,
  SETTINGS_PHONE_MAX,
  SETTINGS_PINCODE_MAX,
  SETTINGS_WEBSITE_MAX,
} from '@/app/frontend_manager/manager_dashboard/business_settings/schemas/manager_business_settings.schemas';
import type {
  ManagerAllSettings,
  ManagerAllSettingsInput,
  SettingsTab,
} from '@/app/frontend_manager/manager_dashboard/business_settings/types/manager_business_settings.types';

interface ManagerBusinessSettingsGeneralTabsProps {
  activeTab: SettingsTab;
  settings: ManagerAllSettings | null;
  control: Control<ManagerAllSettingsInput>;
  register: UseFormRegister<ManagerAllSettingsInput>;
  errors: FieldErrors<ManagerAllSettingsInput>;
}

const GYM_FIELD_MAX_LENGTHS: Record<keyof typeof MANAGER_BUSINESS_SETTINGS_GYM_FIELD_LABELS, number> = {
  gymName: SETTINGS_GYM_NAME_MAX,
  phone: SETTINGS_PHONE_MAX,
  email: SETTINGS_EMAIL_MAX,
  address: SETTINGS_ADDRESS_MAX,
  city: SETTINGS_CITY_STATE_MAX,
  state: SETTINGS_CITY_STATE_MAX,
  pincode: SETTINGS_PINCODE_MAX,
  website: SETTINGS_WEBSITE_MAX,
  gstin: SETTINGS_GSTIN_MAX,
};

const WEEKDAY_LABEL_KEYS = {
  Monday: 'TEXT_DAY_MONDAY',
  Tuesday: 'TEXT_DAY_TUESDAY',
  Wednesday: 'TEXT_DAY_WEDNESDAY',
  Thursday: 'TEXT_DAY_THURSDAY',
  Friday: 'TEXT_DAY_FRIDAY',
  Saturday: 'TEXT_DAY_SATURDAY',
  Sunday: 'TEXT_DAY_SUNDAY',
} as const;

export default function ManagerBusinessSettingsGeneralTabs({
  activeTab,
  settings,
  control,
  register,
  errors,
}: ManagerBusinessSettingsGeneralTabsProps) {
  const t = useTranslations('MANAGER_BUSINESS_SETTINGS');

  if (activeTab === 'region') {
    return (
      <section data-testid="manager_settings-managersettingsmain-tabpanel-1" id="manager-settings-panel-region" role="tabpanel" aria-labelledby="manager-settings-tab-region" className="space-y-5 rounded-xl border border-border bg-card p-5 sm:p-6">
        <div className="flex items-center gap-2 border-b border-border pb-3">
          <Globe size={18} strokeWidth={2} className="text-primary-text" aria-hidden="true" />
          <h2 className="text-base font-semibold text-text-primary">{t('COPY_REGION_AMP_LANGUAGE')}</h2>
        </div>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-text-secondary">{t('COPY_LANGUAGE')}</label>
            <Controller
              name="preferences.language"
              control={control}
              render={({ field }) => (
                <ManagerSearchableDropdown
                  ariaLabel={t('COPY_LANGUAGE')}
                  dataTestId="manager_settings-managersettingsmain-managersearchabledropdown-1"
                  value={field.value}
                  onChange={field.onChange}
                  options={MANAGER_BUSINESS_SETTINGS_LANGUAGE_OPTIONS.map((option) => ({ ...option, label: t(option.labelKey) }))}
                  placeholder={t('COPY_SELECT_LANGUAGE')}
                />
              )}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-text-secondary">{t('COPY_TIMEZONE')}</label>
            <Controller
              name="preferences.timezone"
              control={control}
              render={({ field }) => (
                <ManagerSearchableDropdown
                  ariaLabel={t('COPY_TIMEZONE')}
                  dataTestId="manager_settings-managersettingsmain-managersearchabledropdown-2"
                  value={field.value}
                  onChange={field.onChange}
                  options={MANAGER_BUSINESS_SETTINGS_TIMEZONE_OPTIONS.map((option) => ({ ...option, label: t(option.labelKey) }))}
                  placeholder={t('COPY_SELECT_TIMEZONE')}
                />
              )}
            />
          </div>
        </div>
        {([
          ['preferences.pushNotificationsEnabled', 'TEXT_PUSH_NOTIFICATIONS', 'TEXT_PUSH_NOTIFICATIONS_HELP'],
          ['preferences.emailDailyReports', 'TEXT_EMAIL_DAILY_REPORTS', 'TEXT_EMAIL_DAILY_REPORTS_HELP'],
        ] as const).map(([name, labelKey, descriptionKey]) => (
          <Controller
            key={name}
            name={name}
            control={control}
            render={({ field }) => (
              <label className="flex min-h-11 items-center justify-between gap-4 rounded-xl border border-border bg-input p-3 cursor-pointer">
                <div>
                  <p className="text-sm font-medium text-text-primary">{t(labelKey)}</p>
                  <p className="mt-0.5 text-xs text-text-secondary">{t(descriptionKey)}</p>
                </div>
                <input
                  data-testid={`manager_settings-settings-managersettingsmain-input-${String(name).replaceAll('.', '-')}`}
                  type="checkbox"
                  checked={field.value}
                  onChange={field.onChange}
                  className="h-4 w-4 rounded border-border text-primary focus-visible:ring-2 focus-visible:ring-focus-ring"
                  aria-label={t(labelKey)}
                />
              </label>
            )}
          />
        ))}
      </section>
    );
  }

  if (activeTab === 'gym_profile') {
    return (
      <section data-testid="manager_settings-managersettingsmain-tabpanel-2" id="manager-settings-panel-gym_profile" role="tabpanel" aria-labelledby="manager-settings-tab-gym_profile" className="space-y-5 rounded-xl border border-border bg-card p-5 sm:p-6">
        <div className="flex items-center gap-2 border-b border-border pb-3">
          <Building size={18} strokeWidth={2} className="text-primary-text" aria-hidden="true" />
          <h2 className="text-base font-semibold text-text-primary">{t('COPY_GYM_PROFILE')}</h2>
        </div>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          {(Object.keys(MANAGER_BUSINESS_SETTINGS_GYM_FIELD_LABELS) as Array<keyof typeof MANAGER_BUSINESS_SETTINGS_GYM_FIELD_LABELS>).map((fieldName, mapIndex) => {
            const id = `gym-${String(fieldName)}`;
            const fieldError = errors.gymProfile?.[fieldName]?.message;
            return (
              <div key={fieldName}>
                <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-text-secondary">
                  {t(MANAGER_BUSINESS_SETTINGS_GYM_FIELD_LABEL_KEYS[fieldName])}
                </label>
                <input
                  data-testid={`manager_settings-settings-managersettingsmain-input-${String(fieldName)}`}
                  id={id}
                  type={fieldName === 'email' ? 'email' : fieldName === 'phone' ? 'tel' : 'text'}
                  inputMode={fieldName === 'pincode' ? 'numeric' : fieldName === 'phone' ? 'tel' : undefined}
                  maxLength={GYM_FIELD_MAX_LENGTHS[fieldName]}
                  {...register(`gymProfile.${fieldName}`, {
                    onChange:
                      fieldName === 'pincode'
                        ? (event: React.ChangeEvent<HTMLInputElement>) => {
                            event.target.value = event.target.value.replace(/\D/g, '');
                          }
                        : undefined,
                  })}
                  aria-invalid={Boolean(fieldError)}
                  aria-describedby={fieldError ? `${id}-error` : undefined}
                  className="min-h-11 w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                />
                {fieldError && (
                  <p data-testid={`manager_settings-settings-settingsmain-alert-region-andamp-language-${mapIndex}`} id={`${id}-error`} role="alert" className="mt-1 text-xs text-danger-text">
                    {String(fieldError)}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>
    );
  }

  if (activeTab === 'operating_hours') {
    return (
      <section data-testid="manager_settings-managersettingsmain-tabpanel-3" id="manager-settings-panel-operating_hours" role="tabpanel" aria-labelledby="manager-settings-tab-operating_hours" className="space-y-5 rounded-xl border border-border bg-card p-5 sm:p-6">
        <div className="flex items-center gap-2 border-b border-border pb-3">
          <Clock size={18} strokeWidth={2} className="text-primary-text" aria-hidden="true" />
          <h2 className="text-base font-semibold text-text-primary">{t('COPY_OPERATING_HOURS')}</h2>
        </div>
        {(settings?.operatingHours ?? []).map((item, index) => {
          const localizedDay = item.day in WEEKDAY_LABEL_KEYS ? t(WEEKDAY_LABEL_KEYS[item.day as keyof typeof WEEKDAY_LABEL_KEYS]) : item.day;
          const openError = errors.operatingHours?.[index]?.openTime?.message;
          const closeError = errors.operatingHours?.[index]?.closeTime?.message;
          return (
          <div key={item.day} className="space-y-1.5 rounded-xl border border-border bg-input p-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <Controller
              name={`operatingHours.${index}.isOpen`}
              control={control}
              render={({ field }) => (
                <label className="flex min-h-11 items-center gap-2 sm:w-32 cursor-pointer">
                  <input
                    data-testid={`manager_settings-settings-managersettingsmain-input-${item.day}-is-open`}
                    type="checkbox"
                    checked={field.value}
                    onChange={field.onChange}
                    className="h-4 w-4 rounded border-border text-primary focus-visible:ring-2 focus-visible:ring-focus-ring"
                  />
                  {localizedDay}
                </label>
              )}
            />
            <label className="flex flex-1 items-center gap-2 text-xs text-text-secondary">
              {t('COPY_OPEN')}
              <input
                data-testid={`manager_settings-settings-managersettingsmain-input-${item.day}-open-time`}
                aria-label={t('TEXT_OPENING_TIME_FOR_DAY', { value: localizedDay })}
                aria-invalid={Boolean(openError)}
                aria-describedby={openError ? `operating-hours-open-error-${item.day}` : undefined}
                type="time"
                {...register(`operatingHours.${index}.openTime`)}
                className="min-h-11 flex-1 rounded-lg border border-border bg-card px-3 py-1.5 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              />
            </label>
            <span className="text-text-secondary sm:pt-2">{t('COPY_TEXT')}</span>
            <label className="flex flex-1 items-center gap-2 text-xs text-text-secondary">
              {t('COPY_CLOSE')}
              <input
                data-testid={`manager_settings-settings-managersettingsmain-input-${item.day}-close-time`}
                aria-label={t('TEXT_CLOSING_TIME_FOR_DAY', { value: localizedDay })}
                aria-invalid={Boolean(closeError)}
                aria-describedby={closeError ? `operating-hours-close-error-${item.day}` : undefined}
                type="time"
                {...register(`operatingHours.${index}.closeTime`)}
                className="min-h-11 flex-1 rounded-lg border border-border bg-card px-3 py-1.5 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              />
            </label>
          </div>
          {(openError || closeError) && (
            <div className="space-y-0.5 ps-0 sm:ps-32">
              {openError && <p id={`operating-hours-open-error-${item.day}`} role="alert" className="text-xs text-danger-text">{String(openError)}</p>}
              {closeError && <p id={`operating-hours-close-error-${item.day}`} role="alert" className="text-xs text-danger-text">{String(closeError)}</p>}
            </div>
          )}
          </div>
          );
        })}
      </section>
    );
  }

  return null;
}
