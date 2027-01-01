"use client";
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { TRAINER_MEMBERS_TRAINER_NOTES_ROUTES } from '@/app/frontend_trainer/trainer_members/members_trainer_notes/config/trainer_members_trainer_notes.url_config';

/** Branded in-module not-found state directing trainers back to the directory. */
export default function TrainerNotesNotFound() {
  const t = useTranslations('TRAINER_MEMBERS');
  return (
    <section className="flex flex-col items-center justify-center min-h-80 p-6 text-center text-text-primary space-y-4">
      <p className="text-base font-semibold">{t('TEXT_NO_MEMBER_SELECTED')}</p>
      <Link
        href={TRAINER_MEMBERS_TRAINER_NOTES_ROUTES.DIRECTORY}
        className="min-h-11 inline-flex items-center justify-center px-5 py-2 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
      >
        {t('TEXT_BACK_TO_MEMBERS')}
      </Link>
    </section>
  );
}
