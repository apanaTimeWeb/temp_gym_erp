// RESPONSIBILITY: Server Component entry point for account_security; interactive form logic remains inside TrainerAccountSecurityMain.
import { Suspense } from 'react';
import { getTranslations } from 'next-intl/server';
import type { Metadata } from 'next';
import TrainerAccountSecurityLoading from '@/app/frontend_trainer/trainer_account/account_security/loading';
import TrainerAccountSecurityMain from '@/app/frontend_trainer/trainer_account/account_security/components/TrainerAccountSecurityMain';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('TRAINER_ACCOUNT_SECURITY');
  return {
    title: t('TEXT_SECURITY_PAGE_TITLE'),
    description: t('TEXT_SECURITY_PAGE_DESCRIPTION'),
  };
}

export default function TrainerAccountSecurityPage() {
  return (
    <Suspense fallback={<TrainerAccountSecurityLoading />}>
      <TrainerAccountSecurityMain />
    </Suspense>
  );
}
