// RESPONSIBILITY: Renders the Reports date preset selector and emits calculated date bounds to its parent.
'use client';
import { useTranslations } from 'next-intl';

import { SearchableDropdown } from '@/components/ui/SearchableDropdown';

import { SUPERADMIN_ANALYTICS_REPORTS_DATE_PRESET_OPTIONS } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/constants/superadmin_analytics_reports_center.constants';
import { getSuperadminAnalyticsReportsPresetRange } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/utils/SuperadminAnalyticsReportsCenterDateRangeUtils';

import type {
  DatePreset,
  SuperadminAnalyticsReportsDatePresetDropdownProps,
} from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/types/superadmin_analytics_reports_center_date_preset_dropdown.types';

export function SuperadminAnalyticsReportsCenterDatePresetDropdown({
  value,
  onChange,
}: SuperadminAnalyticsReportsDatePresetDropdownProps) {
  const t = useTranslations('superadmin_analytics_reports');

  const handlePresetChange = (presetValue: string) => {
    const preset = presetValue as DatePreset;
    const { from, to } = getSuperadminAnalyticsReportsPresetRange(preset);
    onChange(preset, from, to);
  };

  return (
    <div className="w-full min-h-11 rounded-xl border border-border-input bg-input shadow-card sm:w-48">
      <SearchableDropdown
        options={SUPERADMIN_ANALYTICS_REPORTS_DATE_PRESET_OPTIONS.map((option) => ({
          label: t(`ui.date_preset_${option.value.toLowerCase()}`),
          value: option.value,
        }))}
        data-testid="superadmin_analytics_reports-superadmin-reports-date-preset-dropdown-preset"
        value={value}
        onChange={(nextValue) => handlePresetChange(String(nextValue))}
        className="border-transparent bg-transparent"
      />
    </div>
  );
}
