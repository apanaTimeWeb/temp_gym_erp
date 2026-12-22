"use client";
// RESPONSIBILITY: Renders the accessible Trainer profile menu button and dropdown actions.
import type { KeyboardEvent as ReactKeyboardEvent, RefObject } from 'react';

import { ChevronDown, LogOut, ShieldCheck, User } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';

import { TRAINER_ACCOUNT_PERSONAL_PROFILE_ROUTES } from '@/app/frontend_trainer/trainer_account/account_personal_profile/config/trainer_account_personal_profile.url_config';
import { TRAINER_ACCOUNT_SECURITY_ROUTES } from '@/app/frontend_trainer/trainer_account/account_security/config/trainer_account_security.url_config';
import TrainerNavigationTooltip from '@/app/frontend_trainer/trainer_navigation/components/TrainerNavigationTooltip';

interface TrainerNavigationProfileMenuProps {
  containerRef: RefObject<HTMLDivElement | null>;
  menuRef: RefObject<HTMLDivElement | null>;
  triggerRef: RefObject<HTMLButtonElement | null>;
  menuId: string;
  isOpen: boolean;
  mounted: boolean;
  greeting: string;
  displayUserName: string;
  displayUserEmail: string;
  displayUserRole: string;
  userNameInitial?: string;
  onOpen: () => void;
  onClose: () => void;
  onToggle: () => void;
  onMenuKeyDown: (event: ReactKeyboardEvent<HTMLDivElement>) => void;
  onRequestLogout: () => void;
}

/**
 * Renders the Trainer header profile trigger button and keyboard-navigable profile menu.
 */
export default function TrainerNavigationProfileMenu({
  containerRef,
  menuRef,
  triggerRef,
  menuId,
  isOpen,
  mounted,
  greeting,
  displayUserName,
  displayUserEmail,
  displayUserRole,
  userNameInitial,
  onOpen,
  onClose,
  onToggle,
  onMenuKeyDown,
  onRequestLogout,
}: TrainerNavigationProfileMenuProps) {
  const t = useTranslations('TRAINER_SHELL');

  return (
    <div
      className="relative"
      ref={containerRef}
      onMouseEnter={onOpen}
      onMouseLeave={onClose}
    >
      <button
        ref={triggerRef}
        type="button"
        aria-label={t('TEXT_OPEN_PROFILE_MENU')}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        aria-controls={menuId}
        onClick={onToggle}
        className="min-h-11 flex items-center gap-2.5 px-2 sm:px-2.5 py-1.5 rounded-xl border border-border bg-card hover:bg-surface-hover hover:border-border-focus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors motion-safe:duration-base cursor-pointer"
        data-testid="trainer_navigation-infrastructure-header_menu"
      >
        <span
          className="w-8 h-8 rounded-lg bg-primary text-on-primary flex items-center justify-center text-xs font-bold shrink-0 shadow-card"
          aria-hidden="true"
        >
          {mounted ? (userNameInitial || <User size={16} strokeWidth={2.2} />) : t('TEXT_A')}
        </span>
        <span className="hidden sm:flex flex-col items-start min-w-0 text-start">
          <span className="text-xs leading-none text-primary-text font-medium">{greeting}</span>
          <strong className="text-sm leading-tight font-semibold text-text-primary truncate max-w-28">
            {displayUserName}
          </strong>
        </span>
        <ChevronDown
          size={14}
          className={`hidden sm:block text-text-secondary motion-safe:transition-transform ${isOpen ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      <div hidden={!isOpen} className="pt-2 absolute end-0 top-full z-50">
        <div
          ref={menuRef}
          id={menuId}
          hidden={!isOpen}
          role="menu"
          aria-label={t('TEXT_PROFILE_MENU')}
          onKeyDown={onMenuKeyDown}
          className="w-64 max-w-[calc(100vw-1.5rem)] bg-popover rounded-2xl shadow-popover border border-border overflow-hidden p-2 space-y-1.5 text-text-primary"
        >
          <div className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl bg-primary-subtle border border-border">
            <div
              className="w-9 h-9 rounded-lg bg-primary text-on-primary flex items-center justify-center text-sm font-bold shrink-0 shadow-card"
              aria-hidden="true"
            >
              {displayUserName.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <TrainerNavigationTooltip content={displayUserName}>
                <p className="text-sm font-bold text-text-primary truncate">{displayUserName}</p>
              </TrainerNavigationTooltip>
              <TrainerNavigationTooltip content={displayUserEmail}>
                <p className="text-xs text-text-secondary truncate">{displayUserEmail || displayUserRole}</p>
              </TrainerNavigationTooltip>
            </div>
          </div>

          <div className="px-2 py-1 space-y-1 text-xs border-b border-border pb-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-text-secondary">{t('TEXT_ROLE_LABEL')}</span>
              <span
                className="font-semibold text-primary-text"
                data-testid="trainer_navigation-header-warning-state-113-1"
              >
                {displayUserRole}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-text-secondary">{t('TEXT_STATUS_LABEL')}</span>
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-semibold border border-border bg-success-bg text-success-text">
                <span className="w-1.5 h-1.5 rounded-full bg-success" aria-hidden="true" />
                {t('TEXT_STATUS_ONLINE')}
              </span>
            </div>
          </div>

          <div className="space-y-1">
            <Link
              href={TRAINER_ACCOUNT_PERSONAL_PROFILE_ROUTES.LIST}
              role="menuitem"
              tabIndex={-1}
              className="flex items-center gap-2 min-h-11 px-2.5 py-2 rounded-lg text-xs font-medium text-info-text hover:bg-surface-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:bg-surface-hover"
              onClick={onClose}
              data-testid="trainer_navigation-infrastructure-header_my_profile"
            >
              <User size={15} strokeWidth={2} aria-hidden="true" /> {t('TEXT_MY_PROFILE')}
            </Link>
            <Link
              href={TRAINER_ACCOUNT_SECURITY_ROUTES.LIST}
              role="menuitem"
              tabIndex={-1}
              className="flex items-center gap-2 min-h-11 px-2.5 py-2 rounded-lg text-xs font-medium text-success-text hover:bg-surface-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:bg-surface-hover"
              onClick={onClose}
              data-testid="trainer_navigation-infrastructure-header_security"
            >
              <ShieldCheck size={15} strokeWidth={2} aria-hidden="true" /> {t('NAV_ACCOUNT_SECURITY')}
            </Link>
          </div>

          <div className="border-t border-border pt-1.5">
            <button
              type="button"
              role="menuitem"
              tabIndex={-1}
              className="w-full flex items-center gap-2 min-h-11 px-2.5 py-2 rounded-lg text-xs text-danger-text border border-border bg-danger-bg hover:bg-danger hover:text-on-danger font-semibold motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
              onClick={onRequestLogout}
              data-testid="trainer_navigation-infrastructure-header_log_out"
            >
              <LogOut size={15} strokeWidth={2} aria-hidden="true" /> {t('TEXT_LOG_OUT')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
