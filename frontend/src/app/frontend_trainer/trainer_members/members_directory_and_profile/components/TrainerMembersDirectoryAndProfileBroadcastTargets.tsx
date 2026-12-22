"use client";
// RESPONSIBILITY: Audience and delivery channel selectors for the Trainer broadcast dialog.
import { Bell, Mail, MessageSquare } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type {
  TrainerMembersBroadcastAudience,
  TrainerMembersBroadcastChannel,
  TrainerMembersBroadcastSummary,
} from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/schemas/TrainerMembersDirectoryAndProfileProfileDataSchemas';

interface TrainerMembersBroadcastTargetsProps {
  audience: TrainerMembersBroadcastAudience;
  channel: TrainerMembersBroadcastChannel;
  counts: TrainerMembersBroadcastSummary;
  onAudienceChange: (value: TrainerMembersBroadcastAudience) => void;
  onChannelChange: (value: TrainerMembersBroadcastChannel) => void;
}

/** Audience and channel segmented toggle selectors for the trainee broadcast modal. */
export default function TrainerMembersDirectoryAndProfileBroadcastTargets({
  audience,
  channel,
  counts,
  onAudienceChange,
  onChannelChange,
}: TrainerMembersBroadcastTargetsProps) {
  const t = useTranslations('TRAINER_MEMBERS');

  const audiences = [
    { id: 'ALL', label: t('TEXT_BROADCAST_AUDIENCE_ALL', { count: counts.totalCount }) },
    { id: 'PT_ONLY', label: t('TEXT_BROADCAST_AUDIENCE_PT', { count: counts.ptCount }) },
    { id: 'ATTENTION_ONLY', label: t('TEXT_BROADCAST_AUDIENCE_ATTENTION', { count: counts.attentionCount }) },
  ] as const;

  return (
    <>
      <fieldset>
        <legend className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1.5">
          {t('TEXT_BROADCAST_TARGET_AUDIENCE')}
        </legend>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {audiences.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onAudienceChange(opt.id)}
              aria-pressed={audience === opt.id}
              className={`min-h-11 p-2.5 rounded-xl border text-xs font-semibold text-center motion-safe:transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
                audience === opt.id
                  ? 'border-primary bg-primary-subtle text-primary-text ring-1 ring-primary'
                  : 'border-border bg-input text-text-secondary hover:text-text-primary'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1.5">
          {t('TEXT_BROADCAST_CHANNEL')}
        </legend>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onChannelChange('WHATSAPP')}
            aria-pressed={channel === 'WHATSAPP'}
            className={`min-h-11 flex-1 flex items-center justify-center gap-1.5 p-2 rounded-xl border text-xs font-semibold motion-safe:transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
              channel === 'WHATSAPP'
                ? 'border-success bg-success-bg text-success-text ring-1 ring-success'
                : 'border-border bg-input text-text-secondary hover:text-text-primary'
            }`}
          >
            <MessageSquare size={18} strokeWidth={2} aria-hidden="true" />
            {t('TEXT_WHATSAPP')}
          </button>
          <button
            type="button"
            onClick={() => onChannelChange('EMAIL')}
            aria-pressed={channel === 'EMAIL'}
            className={`min-h-11 flex-1 flex items-center justify-center gap-1.5 p-2 rounded-xl border text-xs font-semibold motion-safe:transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
              channel === 'EMAIL'
                ? 'border-info bg-info-bg text-info-text ring-1 ring-info'
                : 'border-border bg-input text-text-secondary hover:text-text-primary'
            }`}
          >
            <Mail size={18} strokeWidth={2} aria-hidden="true" />
            {t('TEXT_EMAIL')}
          </button>
          <button
            type="button"
            onClick={() => onChannelChange('PUSH')}
            aria-pressed={channel === 'PUSH'}
            className={`min-h-11 flex-1 flex items-center justify-center gap-1.5 p-2 rounded-xl border text-xs font-semibold motion-safe:transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
              channel === 'PUSH'
                ? 'border-warning bg-warning-bg text-warning-text ring-1 ring-warning'
                : 'border-border bg-input text-text-secondary hover:text-text-primary'
            }`}
          >
            <Bell size={18} strokeWidth={2} aria-hidden="true" />
            {t('TEXT_BROADCAST_APP_PUSH')}
          </button>
        </div>
      </fieldset>
    </>
  );
}
