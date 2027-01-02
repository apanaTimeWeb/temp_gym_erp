'use client';
// RESPONSIBILITY: Main layout for Member Profile Settings loading profile and rendering keyed RHF form.
import { useTranslations } from 'next-intl';

import { displayValue } from '@/lib/display_value';

import { MemberProfileSettingsForm } from '@/app/frontend_member/member_profile/profile_settings/components/MemberProfileSettingsForm';
import { useMemberProfileQueries } from '@/app/frontend_member/member_profile/profile_settings/hooks/useMemberProfileQueries';

export default function MemberProfileSettingsMain() {
  const t = useTranslations('MEMBER_PROFILE_SETTINGS');
  const state = useMemberProfileQueries();

  if (state.loadErrorText) {
    return (
      <div
        role="alert"
        data-testid="member-profile-error"
        className="rounded-xl border border-danger bg-danger-bg p-4 flex flex-wrap items-center justify-between gap-3 text-sm text-danger-text"
      >
        <span>{state.loadErrorText}</span>
        <button
          type="button"
          onClick={state.retryLoad}
          className="min-h-11 px-4 rounded-xl border border-danger text-xs font-semibold hover:bg-card motion-safe:transition-colors"
        >
          {t('ACTIONS.RETRY')}
        </button>
      </div>
    );
  }

  if (state.isLoading || !state.profile) {
    return (
      <div className="max-w-xl space-y-5" aria-busy="true">
        <div className="h-12 w-56 rounded-lg bg-surface-hover motion-safe:animate-pulse" />
        <div className="h-80 w-full rounded-2xl border border-border bg-card motion-safe:animate-pulse" />
      </div>
    );
  }

  const { profile } = state;

  return (
    <div className="max-w-xl space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-text-primary">{t('TITLE')}</h1>
        <p className="text-sm text-secondary">
          {displayValue(profile.fullName)} · {displayValue(profile.memberCode)}
          {profile.email ? ` · ${profile.email}` : ''}
        </p>
      </div>

      {state.feedback && (
        <div
          role={state.feedback.kind === 'error' ? 'alert' : 'status'}
          data-testid="member-profile-feedback"
          className={
            state.feedback.kind === 'error'
              ? 'rounded-xl border border-danger bg-danger-bg px-4 py-2 text-sm text-danger-text'
              : 'rounded-xl border border-success bg-success-bg px-4 py-2 text-sm text-success-text'
          }
        >
          {state.feedback.text}
        </div>
      )}

      <MemberProfileSettingsForm
        key={profile.id}
        profile={profile}
        isSaving={state.isSaving}
        onSubmitProfile={state.saveProfile}
      />
    </div>
  );
}
