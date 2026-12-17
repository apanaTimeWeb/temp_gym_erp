// RESPONSIBILITY: Renders Superadmin roles and editable alert preferences; mutation orchestration stays inside this feature panel.
'use client';

import { useEffect, useRef, useState } from 'react';

import { Bell, Loader2, Save } from 'lucide-react';
import { useLocale as useFormatterLocale, useTranslations } from 'next-intl';
import { toast } from 'sonner';

import Panel from '@/components/ui/Panel';
import { displayValue } from '@/lib/display_value';

import SuperadminTeamAlertPreferencesEmptyState from '@/app/frontend_superadmin/superadmin_team/team_management/components/team_management_states_and_feedback/SuperadminTeamManagementAlertPreferencesEmptyState';
import SuperadminTeamRoleGroupsEmptyState from '@/app/frontend_superadmin/superadmin_team/team_management/components/team_management_states_and_feedback/SuperadminTeamManagementRoleGroupsEmptyState';
import { getSuperadminTeamAlertTranslationKeys } from '@/app/frontend_superadmin/superadmin_team/team_management/constants/superadmin_team_management_alert_translation_keys.constants';
import {
  SuperadminTeamAlertPreferenceApiError,
  useSuperadminTeamManagementAlertPreferences,
} from '@/app/frontend_superadmin/superadmin_team/team_management/hooks/useSuperadminTeamManagementAlertPreferences';
import { formatNumber } from '@/app/frontend_superadmin/superadmin_team/team_management/utils/SuperadminTeamManagementPresentationFormatters';

import type { SuperadminTeamSectionProps } from '@/app/frontend_superadmin/superadmin_team/team_management/types/superadmin_team_management.types';

/**
 * @description Renders Superadmin role groups and editable operator alert preferences with idempotent saving.
 * @dependencies Uses module-local mutation hook, empty states, translation lookup helper, and semantic theme tokens.
 * @edge-cases Preserves dirty checkbox drafts across background server refetches and disables controls during mutation flight.
 */
export default function SuperadminTeamManagementRolesAndAlertPreferencesPanel({ data }: SuperadminTeamSectionProps) {
  const formatterLocale = useFormatterLocale();
  const t = useTranslations('superadmin_team');
  const { savePreferences: persistPreferences, isSaving: saving, error: saveError } =
    useSuperadminTeamManagementAlertPreferences();
  const [draft, setDraft] = useState<Record<string, boolean>>({});
  const lastServerDraftRef = useRef<Record<string, boolean> | null>(null);

  // EFFECT INTENT: Reconciles incoming server alert preferences while preserving unsaved operator edits.
  useEffect(() => {
    const nextServerDraft = Object.fromEntries(data.alerts.map((alert) => [alert.name, alert.enabled]));
    const previousServerDraft = lastServerDraftRef.current;
    setDraft((currentDraft) => {
      if (previousServerDraft === null) return nextServerDraft;
      const merged = { ...nextServerDraft };
      for (const [name, currentValue] of Object.entries(currentDraft)) {
        if (currentValue !== previousServerDraft[name]) merged[name] = currentValue;
      }
      return merged;
    });
    lastServerDraftRef.current = nextServerDraft;
  }, [data.alerts]);

  const handleSave = async () => {
    const preferences = data.alerts.map((alert) => ({ name: alert.name, enabled: draft[alert.name] ?? alert.enabled }));
    try {
      const response = await persistPreferences(preferences);
      const savedDraft = Object.fromEntries(preferences.map((preference) => [preference.name, preference.enabled]));
      // Keep the last observed server baseline until the invalidated query returns.
      setDraft(savedDraft);
      toast.success(response.message, { id: 'superadmin-team-alert-preferences-saved' });
    } catch (error: unknown) {
      const message =
        error instanceof SuperadminTeamAlertPreferenceApiError ? error.message : t('ui.save_preferences_failed');
      toast.error(message, { id: 'superadmin-team-alert-preferences-error' });
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
      <Panel
        title={t('ui.role_groups_02a76b89')}
        description={t('ui.keep_platform_permissions_separated_by_job_r_0c8af13c')}
      >
        <div className="space-y-3">
          {data.roles.length === 0 ? (
            <SuperadminTeamRoleGroupsEmptyState />
          ) : (
            data.roles.map((role) => (
              <div
                key={role.name}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-border bg-input p-3.5"
              >
                <div>
                  <p className="font-semibold text-text-primary">{displayValue(role.name)}</p>
                  <p className="text-xs text-text-secondary">{displayValue(role.scope)}</p>
                </div>
                <span className="text-sm font-medium tabular-nums text-text-primary">
                  {formatNumber(role.permissions, formatterLocale)} {t('ui.permissions_41275a53')}
                </span>
              </div>
            ))
          )}
        </div>
      </Panel>

      <Panel
        title={t('ui.my_alert_preferences_a765856f')}
        description={t('ui.choose_which_platform_alerts_the_current_ope_fa28563e')}
      >
        <div className="space-y-3">
          {data.alerts.length === 0 ? (
            <SuperadminTeamAlertPreferencesEmptyState />
          ) : (
            data.alerts.map((alert) => {
              const alertLabels = getSuperadminTeamAlertTranslationKeys(alert.channel, alert.threshold);
              return (
                <label
                  key={alert.name}
                  className="min-h-11 flex items-center gap-3 rounded-xl border border-border bg-input hover:bg-surface-hover p-3.5 cursor-pointer motion-safe:transition-colors motion-safe:duration-fast"
                >
                  <input
                    type="checkbox"
                    checked={draft[alert.name] ?? alert.enabled}
                    disabled={saving}
                    onChange={(event) => setDraft((prev) => ({ ...prev, [alert.name]: event.target.checked }))}
                    className="size-4 accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                    data-testid={`superadmin_team-superadmin-team-roles-and-alert-preferences-panel-alert-preferences-panel-checkbox-${alert.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
                  />
                  <Bell size={18} strokeWidth={2} className="text-text-secondary shrink-0" aria-hidden="true" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-text-primary">{displayValue(alert.name)}</span>
                    <span className="block truncate text-xs text-text-secondary">
                      {t(alertLabels.channel)} {t('ui.text_176848af')}
                      {t(alertLabels.threshold)}
                    </span>
                  </span>
                </label>
              );
            })
          )}
        </div>
        {saveError ? (
          <p role="alert" className="mt-3 text-sm text-danger-text">
            {saveError instanceof SuperadminTeamAlertPreferenceApiError
              ? saveError.message
              : t('ui.alert_preferences_save_failed')}
          </p>
        ) : null}
        <button
          type="button"
          disabled={saving}
          onClick={() => void handleSave()}
          className="mt-4 inline-flex min-w-36 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-on-primary shadow-card hover:bg-primary-hover disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring min-h-11 cursor-pointer motion-safe:transition-colors motion-safe:duration-base"
          data-testid="superadmin_team-superadmin-team-roles-and-alert-preferences-panel-alert-preferences-panel-button"
        >
          {saving ? (
            <>
              <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" />
              {t('ui.saving_575f5f86')}
            </>
          ) : (
            <>
              <Save size={18} strokeWidth={2} aria-hidden="true" />
              {t('ui.save_preferences')}
            </>
          )}
        </button>
      </Panel>
    </div>
  );
}
