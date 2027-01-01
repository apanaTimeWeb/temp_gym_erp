"use client";
// RESPONSIBILITY: Renders API-backed or session-created member goal milestones without hardcoded fixture data.
import { useState } from 'react';
import { CheckCircle2, Flag, Plus, Target, Trophy } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { TrainerMembersFormatNumber } from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/utils/TrainerMembersDirectoryAndProfileDisplayFormatters';

export interface MemberMilestone {
  id: string;
  title: string;
  targetMetric: string;
  targetDate: string;
  status: 'achieved' | 'in_progress' | 'upcoming';
  progressPercent: number;
}

interface GoalMilestoneTrackerProps {
  milestones: MemberMilestone[];
  onAddMilestone: (milestone: MemberMilestone) => void;
  latestWeightKg?: number | null;
  targetWeightKg?: number | null;
  latestBodyFatPercent?: number | null;
  locale: string;
}

/** Interactive milestone tracker showing real latest metrics and trainer-defined client goals. */
export function TrainerMembersDirectoryAndProfileGoalMilestoneTracker({
  milestones,
  onAddMilestone,
  latestWeightKg,
  targetWeightKg,
  latestBodyFatPercent,
  locale,
}: GoalMilestoneTrackerProps) {
  const t = useTranslations('TRAINER_MEMBERS');
  const [isAddMilestoneOpen, setIsAddMilestoneOpen] = useState(false);
  const [newMilestoneTitle, setNewMilestoneTitle] = useState('');
  const [newMilestoneMetric, setNewMilestoneMetric] = useState('');
  const [newMilestoneDate, setNewMilestoneDate] = useState('');

  const completionPercent = milestones.length
    ? Math.round(
        milestones.reduce((sum, item) => sum + (item.status === 'achieved' ? 100 : item.progressPercent), 0) /
          milestones.length,
      )
    : 0;

  const handleSave = () => {
    if (!newMilestoneTitle.trim()) return;
    onAddMilestone({
      id: `m-${Date.now()}`,
      title: newMilestoneTitle.trim(),
      targetMetric: newMilestoneMetric.trim() || t('TEXT_MILESTONE_CUSTOM_METRIC'),
      targetDate: newMilestoneDate || t('TEXT_MILESTONE_DATE_UNSET'),
      status: 'upcoming',
      progressPercent: 0,
    });
    setNewMilestoneTitle('');
    setNewMilestoneMetric('');
    setNewMilestoneDate('');
    setIsAddMilestoneOpen(false);
  };

  return (
    <div className="bg-card border border-border rounded-xl p-5 space-y-4" data-testid="trainer_members-goal-milestone-tracker">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-primary-subtle text-primary-text flex items-center justify-center border border-border">
            <Target size={18} strokeWidth={2} aria-hidden="true" />
          </div>
          <div>
            <h4 className="font-bold text-text-primary text-base">{t('TEXT_MILESTONE_TRACKER_TITLE')}</h4>
            <p className="text-xs text-text-secondary">
              {targetWeightKg != null
                ? t('TEXT_MILESTONE_TARGET_SUMMARY', { weight: TrainerMembersFormatNumber(targetWeightKg, locale) })
                : t('TEXT_MILESTONE_TRACKER_SUBTITLE')}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setIsAddMilestoneOpen(true)}
          className="min-h-11 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
        >
          <Plus size={18} strokeWidth={2} aria-hidden="true" />
          {t('TEXT_ADD_MILESTONE')}
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-input border border-border rounded-xl p-3">
          <span className="text-xs font-semibold text-text-secondary uppercase">{t('TEXT_WEIGHT_GOAL')}</span>
          <p className="text-sm font-bold text-text-primary mt-0.5">
            {latestWeightKg != null ? `${TrainerMembersFormatNumber(latestWeightKg, locale)} ${t('TEXT_KG')}` : '—'}
            {targetWeightKg != null ? (
              <>
                {' '}
                → <span className="text-success-text">{TrainerMembersFormatNumber(targetWeightKg, locale)} {t('TEXT_KG')}</span>
              </>
            ) : null}
          </p>
        </div>
        <div className="bg-input border border-border rounded-xl p-3">
          <span className="text-xs font-semibold text-text-secondary uppercase">{t('TEXT_BODY_FAT_13AEEC')}</span>
          <p className="text-sm font-bold text-text-primary mt-0.5">
            {latestBodyFatPercent != null ? `${TrainerMembersFormatNumber(latestBodyFatPercent, locale)}%` : '—'}
          </p>
        </div>
        <div className="bg-input border border-border rounded-xl p-3">
          <span className="text-xs font-semibold text-text-secondary uppercase">{t('TEXT_MILESTONE_OVERALL_COMPLETION')}</span>
          <div className="flex items-center gap-2 mt-1">
            <progress value={completionPercent} max={100} className="w-full h-2 rounded-full overflow-hidden accent-primary" />
            <span className="text-xs font-bold text-text-primary tabular-nums">
              {TrainerMembersFormatNumber(completionPercent, locale)}%
            </span>
          </div>
        </div>
      </div>

      {milestones.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-4 text-center text-xs text-text-secondary">
          {t('TEXT_NO_MILESTONES_YET')}
        </div>
      ) : (
        <div className="space-y-2.5">
          {milestones.map((milestone) => (
            <div
              key={milestone.id}
              className="bg-input border border-border rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-start gap-3">
                <div className="mt-0.5">
                  {milestone.status === 'achieved' ? (
                    <CheckCircle2 size={18} strokeWidth={2} className="text-success-text" aria-hidden="true" />
                  ) : milestone.status === 'in_progress' ? (
                    <Trophy size={18} strokeWidth={2} className="text-warning-text" aria-hidden="true" />
                  ) : (
                    <Flag size={18} strokeWidth={2} className="text-text-secondary" aria-hidden="true" />
                  )}
                </div>
                <div>
                  <p className="text-sm font-semibold text-text-primary">{milestone.title}</p>
                  <p className="text-xs text-text-secondary mt-0.5">
                    {t('TEXT_TARGET_LABEL')}: <strong className="text-text-primary">{milestone.targetMetric}</strong> ·{' '}
                    {t('TEXT_TARGET_DATE_LABEL')}: {milestone.targetDate}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <span
                  className={`text-xs font-bold uppercase px-2.5 py-0.5 rounded-full ${
                    milestone.status === 'achieved'
                      ? 'bg-success-bg text-success-text'
                      : milestone.status === 'in_progress'
                        ? 'bg-warning-bg text-warning-text'
                        : 'bg-card text-text-secondary border border-border'
                  }`}
                >
                  {milestone.status === 'achieved'
                    ? t('TEXT_MILESTONE_ACHIEVED')
                    : milestone.status === 'in_progress'
                      ? t('TEXT_MILESTONE_ACTIVE_PCT', { percent: milestone.progressPercent })
                      : t('TEXT_MILESTONE_UPCOMING')}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {isAddMilestoneOpen && (
        <div className="bg-input border border-dashed border-border rounded-xl p-4 space-y-3">
          <h5 className="text-xs font-bold uppercase tracking-wider text-text-primary">{t('TEXT_CONFIGURE_NEW_MILESTONE')}</h5>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              type="text"
              placeholder={t('PLACEHOLDER_MILESTONE_TITLE')}
              aria-label={t('PLACEHOLDER_MILESTONE_TITLE')}
              value={newMilestoneTitle}
              onChange={(e) => setNewMilestoneTitle(e.target.value)}
              className="min-h-11 px-3 py-2 bg-card border border-border-input rounded-lg text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            />
            <input
              type="text"
              placeholder={t('PLACEHOLDER_MILESTONE_METRIC')}
              aria-label={t('PLACEHOLDER_MILESTONE_METRIC')}
              value={newMilestoneMetric}
              onChange={(e) => setNewMilestoneMetric(e.target.value)}
              className="min-h-11 px-3 py-2 bg-card border border-border-input rounded-lg text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            />
            <input
              type="date"
              aria-label={t('TEXT_TARGET_DATE_LABEL')}
              value={newMilestoneDate}
              onChange={(e) => setNewMilestoneDate(e.target.value)}
              className="min-h-11 px-3 py-2 bg-card border border-border-input rounded-lg text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsAddMilestoneOpen(false)}
              className="min-h-11 px-3.5 rounded-lg border border-border text-xs font-semibold text-text-secondary hover:text-text-primary cursor-pointer"
            >
              {t('TEXT_CANCEL')}
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="min-h-11 px-3.5 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover cursor-pointer"
            >
              {t('TEXT_SAVE_MILESTONE')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
