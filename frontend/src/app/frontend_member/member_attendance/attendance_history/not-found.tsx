import { getTranslations } from 'next-intl/server';

export default async function MemberAttendanceNotFound() {
  const t = await getTranslations('MEMBER_ATTENDANCE_HISTORY');
  return (
    <div className="rounded-2xl border border-border bg-card p-6 space-y-2">
      <h1 className="text-lg font-bold text-text-primary">{t('NOT_FOUND.TITLE')}</h1>
      <p className="text-sm text-secondary">{t('NOT_FOUND.DESCRIPTION')}</p>
    </div>
  );
}
