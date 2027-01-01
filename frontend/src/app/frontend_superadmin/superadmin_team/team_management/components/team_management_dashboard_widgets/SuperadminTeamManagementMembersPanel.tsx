// RESPONSIBILITY: Renders SuperadminTeamManagementMembersPanel within its owning Superadmin feature module; no direct backend implementation.
'use client';

import { useLocale as useFormatterLocale, useTranslations } from 'next-intl';

import Panel from '@/components/ui/Panel';
import Tooltip from '@/components/ui/Tooltip';
import { displayValue } from '@/lib/display_value';
import { maskSensitiveData } from '@/lib/formatters';

import SuperadminTeamMembersEmptyState from '@/app/frontend_superadmin/superadmin_team/team_management/components/team_management_states_and_feedback/SuperadminTeamManagementMembersEmptyState';
import {
  getSuperadminTeamStatusBadgeClasses,
  SUPERADMIN_TEAM_STATUS_CODES,
} from '@/app/frontend_superadmin/superadmin_team/team_management/constants/superadmin_team_management_status_badge_config.constants';
import { formatDateTime } from '@/app/frontend_superadmin/superadmin_team/team_management/utils/SuperadminTeamManagementPresentationFormatters';

import type { SuperadminTeamSectionProps } from '@/app/frontend_superadmin/superadmin_team/team_management/types/superadmin_team_management.types';

const TABLE_COLUMN_COUNT = 5;

const MOBILE_CARD_TABLE_CLASSES = [
  'w-full text-sm border-collapse max-md:block max-md:min-w-0',
  'max-md:[&_thead]:sr-only max-md:[&_tbody]:block',
  'max-md:[&_tbody_tr]:mb-3 max-md:[&_tbody_tr]:grid max-md:[&_tbody_tr]:grid-cols-1 max-md:[&_tbody_tr]:w-full',
  'max-md:[&_tbody_tr]:rounded-lg max-md:[&_tbody_tr]:border max-md:[&_tbody_tr]:border-border max-md:[&_tbody_tr]:bg-card',
  'max-md:[&_tbody_td]:grid max-md:[&_tbody_td]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] max-md:[&_tbody_td]:gap-3',
  'max-md:[&_tbody_td]:w-full max-md:[&_tbody_td]:border-0 max-md:[&_tbody_td]:p-3',
  'max-md:[&_tbody_td::before]:content-[attr(data-mobile-label)] max-md:[&_tbody_td::before]:text-text-secondary',
  'max-md:[&_tbody_td::before]:text-xs max-md:[&_tbody_td::before]:font-semibold max-md:[&_tbody_td::before]:uppercase',
].join(' ');

/**
 * @description Owns the SuperadminTeamManagementMembersPanel responsibility within the team_management feature boundary.
 * @dependencies Delegates domain formatting, PII masking, and empty-state rendering to module-local and approved utilities.
 * @edge-cases Preserves masked email display, responsive card stacking below md, and keyboard row focus.
 */
export default function SuperadminTeamManagementMembersPanel({ data }: SuperadminTeamSectionProps) {
  const formatterLocale = useFormatterLocale();
  const t = useTranslations('superadmin_team');

  return (
    <Panel title={t('ui.team_members_8196446d')} description={t('ui.named_access_is_auditable_and_safer_than_sha_4f4a9116')}>
      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className={MOBILE_CARD_TABLE_CLASSES}>
          <thead>
            <tr className="border-b border-border bg-floating text-start text-xs uppercase tracking-wider text-text-secondary">
              <th scope="col" className="sticky start-0 z-10 bg-floating border-e border-border px-4 py-3 text-start font-bold">
                {t('ui.name_49ee3087')}
              </th>
              <th scope="col" className="border-b border-border px-4 py-3 text-start font-bold">
                {t('ui.role_bbbabdbe')}
              </th>
              <th scope="col" className="border-b border-border px-4 py-3 text-start font-bold">
                {t('ui.extra_sign_in_e1918e9e')}
              </th>
              <th scope="col" className="border-b border-border px-4 py-3 text-start font-bold">
                {t('ui.last_sign_in_0d85ffff')}
              </th>
              <th scope="col" className="border-b border-border px-4 py-3 text-start font-bold">
                {t('ui.status_ec53a8c4')}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {data.users.length === 0 ? (
              <tr>
                <td colSpan={TABLE_COLUMN_COUNT} className="p-4">
                  <SuperadminTeamMembersEmptyState />
                </td>
              </tr>
            ) : (
              data.users.map((user) => (
                <tr
                  key={user.id}
                  tabIndex={0}
                  className="hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-fast group focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-focus-ring focus-visible:ring-inset"
                >
                  <td
                    className="sticky start-0 z-10 bg-card group-hover:bg-surface-hover group-focus-within:bg-surface-hover border-e border-border px-4 py-3 motion-safe:transition-colors motion-safe:duration-fast"
                    data-mobile-label={t('ui.name_49ee3087')}
                  >
                    <div className="flex min-w-0 flex-col items-start gap-0.5">
                      <Tooltip content={displayValue(user.name)} className="max-w-full">
                        <div className="max-w-56 truncate font-medium text-text-primary">
                          {displayValue(user.name)}
                        </div>
                      </Tooltip>
                      <Tooltip content={maskSensitiveData(user.email, 'email')} className="max-w-full">
                        <div className="max-w-56 truncate text-xs text-text-secondary">
                          {maskSensitiveData(user.email, 'email')}
                        </div>
                      </Tooltip>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-text-primary" data-mobile-label={t('ui.role_bbbabdbe')}>
                    {displayValue(user.role)}
                  </td>
                  <td className="px-4 py-3 text-text-secondary" data-mobile-label={t('ui.extra_sign_in_e1918e9e')}>
                    {(() => {
                      if (user.mfa === 'Required') return t('ui.mfa_required');
                      if (user.mfa === 'Enabled') return t('ui.mfa_enabled');
                      return t('ui.mfa_unknown');
                    })()}
                  </td>
                  <td className="px-4 py-3 text-text-secondary" data-mobile-label={t('ui.last_sign_in_0d85ffff')}>
                    {displayValue(user.lastLogin ? formatDateTime(user.lastLogin, formatterLocale) : null)}
                  </td>
                  <td className="px-4 py-3" data-mobile-label={t('ui.status_ec53a8c4')}>
                    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${getSuperadminTeamStatusBadgeClasses(user.status)}`}>
                      {(() => {
                        if (user.status === SUPERADMIN_TEAM_STATUS_CODES.ACTIVE) return t('ui.status_active');
                        if (user.status === SUPERADMIN_TEAM_STATUS_CODES.DISABLED) return t('ui.status_disabled');
                        return t('ui.status_unknown');
                      })()}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}
