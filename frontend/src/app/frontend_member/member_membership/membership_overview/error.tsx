'use client';

import { useTranslations } from 'next-intl';

export interface MemberMembershipErrorProps {
  reset: () => void;
}

export default function MemberMembershipError({ reset }: MemberMembershipErrorProps) {
  const t = useTranslations('MEMBER_MEMBERSHIP_OVERVIEW');
  return (
    <div role="alert" className="rounded-2xl border border-danger bg-card p-6 space-y-4">
      <h1 className="text-lg font-bold text-text-primary">{t('ROUTE_ERROR.TITLE')}</h1>
      <p className="text-sm text-secondary">{t('ROUTE_ERROR.DESCRIPTION')}</p>
      <button
        type="button"
        onClick={reset}
        className="min-h-11 px-4 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover motion-safe:transition-colors"
      >
        {t('ACTIONS.RETRY')}
      </button>
    </div>
  );
}
