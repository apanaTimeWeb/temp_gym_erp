// RESPONSIBILITY: Displays the Superadmin avatar, name, role badge, 2FA status, and last-login metadata.
'use client';

import { useState } from 'react';

import { ShieldCheck, ShieldOff } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import Image from 'next/image';

import {
  formatDate,
  formatDateTime,
} from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/utils/SuperadminAccountProfileOverviewFormatters';
import { displayValue } from '@/lib/display_value';

import type { SuperadminAccountProfileAvatarCardProps } from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/types/superadmin_account_profile_overview_avatar_card.types';

/**
 * @description Renders read-only Superadmin identity summary card with localized dates and null-safe display fallbacks.
 * @dependencies Uses next-intl locale, feature-local formatters, and global displayValue() primitive.
 * @edge-case Falls back to user initials when avatarUrl is absent or fails to load; handles narrow 320px viewports without overflow.
 */
export default function SuperadminAccountProfileOverviewAvatarCard({
  profile,
}: SuperadminAccountProfileAvatarCardProps) {
  const t = useTranslations('superadmin_account_profile_overview');
  const locale = useLocale();
  const [failedAvatarUrl, setFailedAvatarUrl] = useState<string | null>(null);

  if (!profile) return null;

  const avatarFailed = Boolean(profile.avatarUrl && failedAvatarUrl === profile.avatarUrl);

  const initials = (profile.name?.trim() || 'SA')
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
  const lastLogin = profile.lastLoginAt ? formatDateTime(profile.lastLoginAt, locale) : displayValue(null);
  const memberSince = formatDate(profile.createdAt, locale);

  return (
    <div className="min-w-0 bg-card border border-border rounded-xl p-5 sm:p-6 flex flex-col items-center text-center gap-4 shadow-card">
      <div className="w-20 h-20 overflow-hidden rounded-full bg-primary-subtle border-2 border-border-focus flex items-center justify-center shrink-0">
        {profile.avatarUrl && !avatarFailed ? (
          <Image
            src={profile.avatarUrl}
            alt={t('ui.profile_avatar_alt', { name: displayValue(profile.name) })}
            width={80}
            height={80}
            unoptimized
            onError={() => setFailedAvatarUrl(profile.avatarUrl ?? null)}
            className="h-full w-full object-cover"
          />
        ) : (
          <span className="text-page-title font-bold text-text-primary">{initials}</span>
        )}
      </div>

      <div className="min-w-0 w-full">
        <h2 className="text-section-title font-bold text-text-primary break-words">{displayValue(profile.name)}</h2>
        <p className="text-sm text-text-secondary break-all">{displayValue(profile.email)}</p>
      </div>

      <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-primary-subtle rounded-full">
        <ShieldCheck size={18} strokeWidth={2} className="text-primary-text shrink-0" aria-hidden="true" />
        <span className="text-xs font-semibold text-primary-text">{t('ui.superadmin_5da4ea4')}</span>
      </div>

      <div className="w-full border-t border-border pt-4 space-y-2.5 text-sm">
        <div className="flex items-start justify-between gap-2">
          <span className="text-text-secondary text-start">{t('ui.last_login_920ecc3')}</span>
          <span className="text-text-primary text-end break-words">{lastLogin}</span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-text-secondary text-start">{t('ui.2fa_02afb25')}</span>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
              profile.twoFactorEnabled ? 'bg-success-bg text-success-text' : 'bg-danger-bg text-danger-text'
            }`}
          >
            {profile.twoFactorEnabled ? (
              <ShieldCheck size={18} strokeWidth={2} aria-hidden="true" />
            ) : (
              <ShieldOff size={18} strokeWidth={2} aria-hidden="true" />
            )}
            {profile.twoFactorEnabled ? t('ui.enabled') : t('ui.disabled')}
          </span>
        </div>
        <div className="flex items-start justify-between gap-2">
          <span className="text-text-secondary text-start">{t('ui.member_since_5311e63')}</span>
          <span className="text-text-primary text-end break-words">{memberSince}</span>
        </div>
      </div>
    </div>
  );
}
