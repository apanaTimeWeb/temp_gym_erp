'use client';

// DATA FLOW: SuperadminAccountSecurityForm props → useSuperadminAccountSecurityTwoFactorForm → 2FA section controls.
// RESPONSIBILITY: Manages 2FA password confirmation state, double-click guard, disable-2FA confirm dialog, and safe error feedback.

import { useRef, useState } from 'react';

import { useTranslations } from 'next-intl';

import { getSafeSuperadminAccountSecurityErrorMessage } from '@/app/frontend_superadmin/superadmin_account/account_security/utils/SuperadminAccountSecurityFormApiErrors';
import { useConfirm } from '@/components/ui/Feedback/ConfirmProvider';

import type { SuperadminAccountProfileSecurityFormProps } from '@/app/frontend_superadmin/superadmin_account/account_security/types/superadmin_account_security_security_form.types';

/**
 * @description Manages password-confirmed 2FA enable/disable interactions with fail-closed Rule 71 confirmation on disable.
 * @dependencies Uses useConfirm() and getSafeSuperadminAccountSecurityErrorMessage.
 * @edge-case Guards against double-click re-entry via ref and never proceeds when confirm() rejects or is cancelled.
 */
export function useSuperadminAccountSecurityTwoFactorForm({
  profile,
  onToggle2FA,
}: Pick<SuperadminAccountProfileSecurityFormProps, 'profile' | 'onToggle2FA'>) {
  const t = useTranslations('superadmin_account_security');
  const { confirm } = useConfirm();

  const [twoFAPassword, setTwoFAPassword] = useState('');
  const [showTwoFAPassword, setShowTwoFAPassword] = useState(false);
  const [twoFAFieldError, setTwoFAFieldError] = useState<string | null>(null);
  const [twoFAServerError, setTwoFAServerError] = useState<string | null>(null);
  const twoFAInputRef = useRef<HTMLInputElement | null>(null);
  const twoFAInFlightRef = useRef(false);

  const handleTwoFAPasswordChange = (value: string): void => {
    setTwoFAPassword(value);
    if (twoFAFieldError && value.trim()) setTwoFAFieldError(null);
    if (twoFAServerError) setTwoFAServerError(null);
  };

  const handleToggle2FA = async (): Promise<void> => {
    if (twoFAInFlightRef.current) return;
    if (!twoFAPassword.trim()) {
      setTwoFAFieldError(t('ui.2fa_password_required'));
      twoFAInputRef.current?.focus();
      if (twoFAInputRef.current && typeof twoFAInputRef.current.scrollIntoView === 'function') {
        twoFAInputRef.current.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }
      return;
    }
    setTwoFAFieldError(null);
    setTwoFAServerError(null);
    twoFAInFlightRef.current = true;

    try {
      if (profile.twoFactorEnabled) {
        let confirmed = false;
        try {
          confirmed = await confirm({
            title: t('ui.disable_2fa_confirm_title'),
            message: t('ui.disable_2fa_confirm_message'),
            type: 'danger',
            confirmText: t('ui.disable_2fa_dc13dc6'),
            cancelText: t('actions.cancel'),
          });
        } catch {
          setTwoFAServerError(t('ui.action_failed_retry'));
          return;
        }
        if (!confirmed) return;
      }

      await onToggle2FA({ enabled: !profile.twoFactorEnabled, password: twoFAPassword });
      setTwoFAPassword('');
    } catch (error: unknown) {
      setTwoFAServerError(getSafeSuperadminAccountSecurityErrorMessage(error, t('ui.action_failed_retry')));
    } finally {
      twoFAInFlightRef.current = false;
    }
  };

  return {
    twoFAPassword,
    handleTwoFAPasswordChange,
    showTwoFAPassword,
    toggleShowTwoFAPassword: () => setShowTwoFAPassword((v) => !v),
    twoFAFieldError,
    twoFAServerError,
    twoFAInputRef,
    handleToggle2FA,
  };
}
