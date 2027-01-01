// RESPONSIBILITY: Renders SuperadminTeamManagementPageHeader within its owning Superadmin feature module; no direct backend implementation.
'use client';

import { Briefcase } from 'lucide-react';
import { useTranslations } from 'next-intl';

/**
 * @description Renders the Platform Team page heading and role-access summary banner.
 * @dependencies Uses localized superadmin_team translations and semantic design tokens.
 * @edge-case Maintains non-overflowing text wrapping and readable contrast from 320px–1920px.
 */
export default function SuperadminTeamManagementPageHeader() {
  const t = useTranslations('superadmin_team');
  return (
    <section className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card flex items-center justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-page-title font-bold text-text-primary break-words">{t('ui.platform_team_0225e1f8')}</h1>
        <p className="mt-1 text-sm text-text-secondary">{t('ui.internal_access_operator_roles_active_accoun_c46895b6')}</p>
      </div>
      <span className="p-3 rounded-xl border border-border bg-primary-subtle text-primary-text shrink-0" aria-hidden="true">
        <Briefcase size={18} strokeWidth={2} />
      </span>
    </section>
  );
}
