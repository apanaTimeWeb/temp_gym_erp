// RESPONSIBILITY: Renders the comparison workflow from query-backed view models; API and comparison logic stay in hooks.
"use client";
import { useTranslations } from 'next-intl';
import { useTrainerCoachingProgressComparisonComparisonScreen } from '../hooks/useTrainerCoachingProgressComparisonComparisonScreen';
import TrainerProgressTrackingComparisonView from './TrainerCoachingProgressComparisonProgressTrackingComparisonView';
export default function TrainerCoachingProgressComparisonMain() {
 const t = useTranslations('TRAINER_PROGRESS_TRACKING');
 const model = useTrainerCoachingProgressComparisonComparisonScreen();
 return <main className="min-h-full space-y-5 bg-page p-4 text-text-primary sm:p-6 max-w-full min-w-0"><div className="relative overflow-hidden rounded-2xl border border-violet-500/30 bg-card dark:bg-gradient-to-br dark:from-[#1D1638] dark:via-[#141B2D] dark:to-[#0C1220] p-5 sm:p-6 shadow-card"><span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#A855F7] via-[#38BDF8] to-transparent" /><h1 className="text-page-title font-extrabold text-text-primary">{t('TEXT_COMPARE_MEMBERS')}</h1><p className="text-sm text-secondary mt-1">Benchmark body composition, strength gains, and fitness trends side-by-side across clients.</p></div><TrainerProgressTrackingComparisonView model={model} /></main>;
}
