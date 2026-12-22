"use client";
// RESPONSIBILITY: Renders API-backed member measurements, milestones, and progress photos without hardcoded mock fixtures.
import { useState } from 'react';
import { Calculator, Camera, Eye, Plus, Sparkles, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import Image from 'next/image';
import { displayValue } from '@/lib/display_value';
import {
  TrainerMembersDirectoryAndProfileGoalMilestoneTracker,
  type MemberMilestone,
} from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/components/TrainerMembersDirectoryAndProfileGoalMilestoneTracker';
import TrainerInfrastructureSkeletonBlock from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/components/TrainerMembersDirectoryAndProfileTrainerInfrastructureSkeletonBlock';
import { useTrainerMembersMemberProgressEntriesQuery } from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/hooks/useTrainerMembersDirectoryAndProfileProfileQueries';
import { useTrainerMembersSelectedMember } from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/hooks/useTrainerMembersDirectoryAndProfileSelectedMember';
import { useTrainerMembersStore } from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/state/useTrainerMembersDirectoryAndProfileStore';
import {
  TrainerMembersFormatDate,
  TrainerMembersFormatNumber,
} from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/utils/TrainerMembersDirectoryAndProfileDisplayFormatters';

/** Renders API-backed measurements, real milestones, and transformation photos for the selected member. */
export default function TrainerMembersProfileProgress() {
  const locale = useLocale();
  const t = useTranslations('TRAINER_MEMBERS');
  const memberId = useTrainerMembersStore((state) => state.selectedMemberId);
  const { member: selectedMember } = useTrainerMembersSelectedMember();
  const progressQuery = useTrainerMembersMemberProgressEntriesQuery(memberId ?? '');
  const { data: entries = [], isPending, isError, refetch } = progressQuery;

  const [customPhotos, setCustomPhotos] = useState<string[]>([]);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [newPhotoUrl, setNewPhotoUrl] = useState('');
  const [newPhotoTag, setNewPhotoTag] = useState('Front View');
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null);
  const [milestones, setMilestones] = useState<MemberMilestone[]>([]);

  if (!memberId) return null;
  if (isPending) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4" aria-busy="true">
        <TrainerInfrastructureSkeletonBlock className="h-56 rounded-xl" />
        <TrainerInfrastructureSkeletonBlock className="h-56 rounded-xl" />
      </div>
    );
  }
  if (isError) {
    return (
      <div role="alert" className="rounded-xl border border-border bg-danger-bg p-4 text-danger-text" data-testid="trainer_members-trainer_members-profile-danger-state-23-1">
        <p>{t('TEXT_UNABLE_TO_LOAD_PROGRESS_DATA_RETRY_THE_P_82DE8426')}</p>
        <button
          type="button"
          onClick={() => void refetch()}
          className="mt-2 min-h-11 rounded-lg px-3 font-semibold underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
        >
          {t('TEXT_REFRESH')}
        </button>
      </div>
    );
  }

  const ordered = [...entries].sort((a, b) => a.date.localeCompare(b.date));
  const latest = ordered.at(-1);
  const first = ordered.at(0);
  const delta = latest && first ? latest.weightKg - first.weightKg : null;
  const metrics = latest
    ? [
        [t('TEXT_WEIGHT'), `${TrainerMembersFormatNumber(latest.weightKg, locale)} ${t('TEXT_KG')}`, delta === null ? '—' : `${delta >= 0 ? '+' : ''}${TrainerMembersFormatNumber(delta, locale)} ${t('TEXT_KG')}`],
        [t('TEXT_BODY_FAT_13AEEC'), latest.bodyFatPercent == null ? '—' : `${TrainerMembersFormatNumber(latest.bodyFatPercent, locale)}%`, latest.bodyFatPercent == null || first?.bodyFatPercent == null ? '—' : `${TrainerMembersFormatNumber(latest.bodyFatPercent - first.bodyFatPercent, locale)}%`],
        [t('TEXT_CHEST'), latest.chestCm == null ? '—' : `${TrainerMembersFormatNumber(latest.chestCm, locale)} ${t('TEXT_CM')}`, ''],
        [t('TEXT_WAIST'), latest.waistCm == null ? '—' : `${TrainerMembersFormatNumber(latest.waistCm, locale)} ${t('TEXT_CM')}`, ''],
        [t('TEXT_MUSCLE_MASS'), latest.muscleMassKg == null ? '—' : `${TrainerMembersFormatNumber(latest.muscleMassKg, locale)} ${t('TEXT_KG')}`, ''],
      ]
    : [];
  const bmi = latest?.bmi ?? null;

  const allPhotos = [...(latest?.progressPhotos ?? []), ...customPhotos];
  const beforePhoto = allPhotos[0];
  const afterPhoto = allPhotos.length > 1 ? allPhotos[allPhotos.length - 1] : null;

  const handleAddPhoto = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPhotoUrl.trim()) return;
    setCustomPhotos((prev) => [...prev, newPhotoUrl.trim()]);
    setNewPhotoUrl('');
    setIsUploadOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="font-bold text-text-primary">{t('TEXT_PROGRESS_MEASUREMENTS')}</h3>
        <span className="text-xs text-text-secondary">{t('TEXT_SOURCE_TRAINER_PROGRESS_API')}</span>
      </div>

      {latest ? (
        <>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {metrics.map(([label, current, change]) => (
              <div key={label} className="bg-card border border-border rounded-xl p-4">
                <p className="text-xs text-text-secondary mb-1">{label}</p>
                <p className="text-lg font-bold text-text-primary">{current}</p>
                <p className="text-xs text-text-secondary mt-1">{displayValue(change)}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2 bg-card border border-border rounded-xl p-5">
              <h4 className="font-semibold text-text-primary mb-4">{t('TEXT_MEASUREMENT_HISTORY')}</h4>
              <div className="space-y-3">
                {ordered.map((entry) => (
                  <div key={entry.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
                    <span className="text-sm text-text-secondary">{TrainerMembersFormatDate(entry.date, locale)}</span>
                    <span className="text-sm font-semibold">
                      {entry.weightKg == null ? '—' : `${TrainerMembersFormatNumber(entry.weightKg, locale)} ${t('TEXT_KG')}`}
                    </span>
                    <span className="text-sm text-text-secondary">
                      {t('TEXT_BMI')} {entry.bmi == null ? '—' : TrainerMembersFormatNumber(entry.bmi, locale)}
                    </span>
                    <span className="text-sm text-text-secondary">
                      {t('TEXT_BODY_FAT_13AEEC')} {entry.bodyFatPercent == null ? '—' : `${TrainerMembersFormatNumber(entry.bodyFatPercent, locale)}%`}
                    </span>
                  </div>
                ))}
              </div>
            </div>
            <div className="bg-card border border-border rounded-xl p-5 flex flex-col items-center justify-center text-center">
              <div className="w-12 h-12 rounded-full bg-info-bg text-info-text flex items-center justify-center mb-3" data-testid="trainer_members-trainer_members-profile-info-state-42-2">
                <Calculator size={18} strokeWidth={2} aria-hidden="true" />
              </div>
              <h4 className="text-sm font-semibold text-text-secondary">{t('TEXT_CURRENT_BMI_EDA3C8')}</h4>
              <p className="text-kpi font-bold text-text-primary">{bmi == null ? '—' : TrainerMembersFormatNumber(bmi, locale)}</p>
            </div>
          </div>

          <TrainerMembersDirectoryAndProfileGoalMilestoneTracker
            milestones={milestones}
            onAddMilestone={(newMilestone) => setMilestones((prev) => [...prev, newMilestone])}
            latestWeightKg={latest?.weightKg}
            targetWeightKg={selectedMember?.targetWeightKg}
            latestBodyFatPercent={latest?.bodyFatPercent}
            locale={locale}
          />

          <div className="bg-card border border-border rounded-xl p-5 space-y-4" data-testid="trainer_members-progress-photos-section">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Camera size={18} className="text-text-primary" strokeWidth={2} aria-hidden="true" />
                <h4 className="font-semibold text-text-primary">{t('TEXT_PROGRESS_PHOTOS')}</h4>
              </div>
              <button
                type="button"
                onClick={() => setIsUploadOpen(true)}
                className="min-h-11 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                data-testid="trainer_members-upload-progress-photo-button"
              >
                <Plus size={18} strokeWidth={2} aria-hidden="true" />
                {t('TEXT_ADD_PROGRESS_PHOTO')}
              </button>
            </div>

            {beforePhoto && afterPhoto && (
              <div className="rounded-xl border border-border bg-input p-4 space-y-3" data-testid="trainer_members-transformation-comparison">
                <div className="flex items-center gap-2 text-xs font-bold text-text-primary uppercase tracking-wider">
                  <Sparkles size={18} strokeWidth={2} className="text-primary-text" aria-hidden="true" />
                  <span>{t('TEXT_TRANSFORMATION_COMPARISON')}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs text-text-secondary">
                      <span className="font-semibold text-text-primary">{t('TEXT_BEFORE_BASELINE')}</span>
                      <span>{first ? TrainerMembersFormatDate(first.date, locale) : '—'}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedPhoto(beforePhoto)}
                      className="w-full aspect-square relative rounded-lg overflow-hidden bg-input cursor-pointer group border border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                    >
                      <Image src={beforePhoto} alt={t('TEXT_BEFORE_BASELINE')} fill unoptimized sizes="(max-width: 768px) 100vw, 50vw" className="object-cover motion-safe:group-hover:scale-105 motion-safe:transition-transform duration-slow" />
                      <span className="absolute inset-0 bg-overlay-backdrop opacity-0 group-hover:opacity-100 flex items-center justify-center motion-safe:transition-opacity text-on-primary text-xs font-semibold gap-1">
                        <Eye size={18} strokeWidth={2} aria-hidden="true" /> {t('TEXT_VIEW_PHOTO')}
                      </span>
                    </button>
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs text-text-secondary">
                      <span className="font-semibold text-text-primary">{t('TEXT_AFTER_CURRENT')}</span>
                      <span>{TrainerMembersFormatDate(latest.date, locale)}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedPhoto(afterPhoto)}
                      className="w-full aspect-square relative rounded-lg overflow-hidden bg-input cursor-pointer group border border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                    >
                      <Image src={afterPhoto} alt={t('TEXT_AFTER_CURRENT')} fill unoptimized sizes="(max-width: 768px) 100vw, 50vw" className="object-cover motion-safe:group-hover:scale-105 motion-safe:transition-transform duration-slow" />
                      <span className="absolute inset-0 bg-overlay-backdrop opacity-0 group-hover:opacity-100 flex items-center justify-center motion-safe:transition-opacity text-on-primary text-xs font-semibold gap-1">
                        <Eye size={18} strokeWidth={2} aria-hidden="true" /> {t('TEXT_VIEW_PHOTO')}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {allPhotos.length > 0 ? (
              <div>
                <p className="text-xs text-text-secondary mb-3">{t('TEXT_ALL_RECORDED_PHOTOS', { count: allPhotos.length })}</p>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {allPhotos.map((src, index) => (
                    <button
                      key={`${src}-${index}`}
                      type="button"
                      onClick={() => setSelectedPhoto(src)}
                      className="w-full aspect-square relative rounded-lg overflow-hidden bg-input cursor-pointer group border border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                    >
                      <Image src={src} alt={t('TEXT_PROGRESS_PHOTO_ALT', { index: index + 1 })} fill unoptimized sizes="(max-width: 768px) 50vw, 25vw" className="object-cover motion-safe:group-hover:scale-105 motion-safe:transition-transform duration-slow" />
                      <span className="absolute inset-0 bg-overlay-backdrop opacity-0 group-hover:opacity-100 flex items-center justify-center motion-safe:transition-opacity text-on-primary text-xs font-semibold gap-1">
                        <Eye size={18} strokeWidth={2} aria-hidden="true" /> {t('TEXT_VIEW_PHOTO')}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="text-center py-6 border border-dashed border-border rounded-xl space-y-2">
                <Camera size={18} className="mx-auto text-text-secondary" strokeWidth={2} aria-hidden="true" />
                <p className="text-sm text-text-secondary">{t('TEXT_NO_PROGRESS_PHOTOS_RECORDED')}</p>
                <p className="text-xs text-text-secondary">{t('TEXT_UPLOAD_PROGRESS_PHOTO_HINT')}</p>
              </div>
            )}
          </div>

          {isUploadOpen && (
            <div className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop p-4 overflow-y-auto" role="dialog" aria-modal="true" aria-labelledby="upload-photo-title">
              <div className="bg-overlay border border-border rounded-xl w-full max-w-md p-5 space-y-4 shadow-dialog my-auto">
                <div className="flex items-center justify-between pb-3 border-b border-border">
                  <h3 id="upload-photo-title" className="text-base font-semibold text-text-primary">{t('TEXT_ADD_PROGRESS_PHOTO')}</h3>
                  <button type="button" onClick={() => setIsUploadOpen(false)} aria-label={t('TEXT_CLOSE_MODAL')} className="min-h-11 min-w-11 inline-flex items-center justify-center text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded-lg cursor-pointer">
                    <X size={18} strokeWidth={2} aria-hidden="true" />
                  </button>
                </div>
                <form onSubmit={handleAddPhoto} className="space-y-4">
                  <div>
                    <label htmlFor="photo-url-input" className="block text-xs font-semibold text-text-secondary mb-1">{t('TEXT_PHOTO_URL_LABEL')}</label>
                    <input
                      id="photo-url-input"
                      type="url"
                      required
                      placeholder="https://..."
                      value={newPhotoUrl}
                      onChange={(e) => setNewPhotoUrl(e.target.value)}
                      className="w-full min-h-11 px-3 py-2 bg-input border border-border-input rounded-lg text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                    />
                  </div>
                  <div>
                    <label htmlFor="photo-tag-select" className="block text-xs font-semibold text-text-secondary mb-1">{t('TEXT_PHOTO_TAG_LABEL')}</label>
                    <select
                      id="photo-tag-select"
                      value={newPhotoTag}
                      onChange={(e) => setNewPhotoTag(e.target.value)}
                      className="w-full min-h-11 px-3 py-2 bg-input border border-border-input rounded-lg text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                    >
                      <option value="Front View">{t('TEXT_PHOTO_TAG_FRONT')}</option>
                      <option value="Side View">{t('TEXT_PHOTO_TAG_SIDE')}</option>
                      <option value="Back View">{t('TEXT_PHOTO_TAG_BACK')}</option>
                      <option value="Transformation">{t('TEXT_PHOTO_TAG_TRANSFORMATION')}</option>
                    </select>
                  </div>
                  <div className="flex justify-end gap-2 pt-2">
                    <button type="button" onClick={() => setIsUploadOpen(false)} className="min-h-11 px-4 py-2 rounded-lg border border-border text-xs font-semibold text-text-secondary hover:text-text-primary cursor-pointer">{t('TEXT_CANCEL')}</button>
                    <button type="submit" disabled={!newPhotoUrl.trim()} className="min-h-11 px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover disabled:opacity-50 cursor-pointer">{t('TEXT_SAVE_PROGRESS_PHOTO')}</button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {selectedPhoto && (
            <div className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop p-4 overflow-y-auto" role="dialog" aria-modal="true" aria-label={t('TEXT_EXPANDED_PHOTO_VIEW')} onClick={() => setSelectedPhoto(null)}>
              <div className="relative max-w-2xl w-full max-h-dialog-desktop my-auto flex flex-col items-center" onClick={(e) => e.stopPropagation()}>
                <button type="button" onClick={() => setSelectedPhoto(null)} className="self-end mb-2 min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg bg-overlay border border-border text-text-primary hover:text-primary-text cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" aria-label={t('TEXT_CLOSE_MODAL')}>
                  <X size={18} strokeWidth={2} aria-hidden="true" />
                </button>
                <div className="w-full aspect-square relative rounded-xl overflow-hidden bg-input border border-border shadow-dialog">
                  <Image src={selectedPhoto} alt={t('TEXT_EXPANDED_PHOTO_VIEW')} fill unoptimized className="object-contain" />
                </div>
              </div>
            </div>
          )}
        </>
      ) : (
        <p className="text-sm text-text-secondary">{t('TEXT_NO_MEASUREMENTS_RECORDED_YET')}</p>
      )}
    </div>
  );
}
