"use client";
// RESPONSIBILITY: Renders the header notifications bell trigger and popover menu.
import type { RefObject } from 'react';

import { Bell, ChevronRight } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';

import { TRAINER_ACCOUNT_NOTIFICATIONS_ROUTES } from '@/app/frontend_trainer/trainer_account/account_notifications/config/trainer_account_notifications.url_config';
import type { TrainerHeaderNotificationItem } from '@/app/frontend_trainer/trainer_navigation/types/TrainerNavigationTypes';

interface TrainerNavigationNotificationsMenuProps {
  containerRef: RefObject<HTMLDivElement | null>;
  notifications: TrainerHeaderNotificationItem[];
  unreadCount: number;
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
  onToggle: () => void;
  onMarkAllRead: () => void;
  onMarkRead: (id: string) => void;
}

/**
 * Renders the Trainer header notification bell and unread notifications popover.
 */
export default function TrainerNavigationNotificationsMenu({
  containerRef,
  notifications,
  unreadCount,
  isOpen,
  onOpen,
  onClose,
  onToggle,
  onMarkAllRead,
  onMarkRead,
}: TrainerNavigationNotificationsMenuProps) {
  const t = useTranslations('TRAINER_SHELL');

  return (
    <div
      ref={containerRef}
      className="relative"
      onMouseEnter={onOpen}
      onMouseLeave={onClose}
    >
      <Link
        href={TRAINER_ACCOUNT_NOTIFICATIONS_ROUTES.LIST}
        aria-label={t('TEXT_OPEN_NOTIFICATIONS')}
        aria-expanded={isOpen}
        aria-haspopup="true"
        onClick={(event) => {
          if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
            event.preventDefault();
            onToggle();
          }
        }}
        className="relative min-w-11 min-h-11 inline-flex items-center justify-center rounded-xl border border-border bg-info-bg text-info-text hover:bg-surface-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring shadow-card"
        data-testid="trainer_navigation-infrastructure-header_open_notifications"
      >
        <Bell size={18} strokeWidth={2} aria-hidden="true" />
        {unreadCount > 0 && (
          <span
            className="absolute top-2 end-2 w-2.5 h-2.5 rounded-full bg-danger ring-2 ring-header"
            aria-hidden="true"
          />
        )}
      </Link>

      {isOpen && (
        <div className="pt-2 absolute end-0 top-full z-50">
          <div
            role="region"
            aria-label={t('TEXT_NOTIFICATIONS_DROPDOWN')}
            data-testid="trainer-notifications-dropdown"
            className="w-80 sm:w-96 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-border bg-popover text-text-primary shadow-popover overflow-hidden"
          >
            <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-border bg-overlay">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-bold text-xs uppercase tracking-wider text-text-primary">
                  {t('TEXT_NOTIFICATIONS')}
                </span>
                {unreadCount > 0 ? (
                  <span className="rounded-full bg-info-bg border border-border px-2 py-0.5 text-xs font-semibold text-info-text">
                    {t('TEXT_NEW_COUNT', { count: unreadCount })}
                  </span>
                ) : (
                  <span className="rounded-full bg-card border border-border px-2 py-0.5 text-xs font-medium text-text-secondary">
                    {t('TEXT_ALL_CAUGHT_UP')}
                  </span>
                )}
              </div>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={onMarkAllRead}
                  className="min-h-11 px-2 text-xs font-semibold text-primary-text hover:text-primary-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded-lg cursor-pointer"
                >
                  {t('TEXT_MARK_ALL_READ')}
                </button>
              )}
            </div>

            <div className="max-h-72 overflow-y-auto divide-y divide-border">
              {notifications.length === 0 ? (
                <p className="px-4 py-6 text-center text-xs text-text-secondary">
                  {t('TEXT_NO_NOTIFICATIONS')}
                </p>
              ) : (
                notifications.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onMarkRead(item.id)}
                    className={`w-full min-h-11 p-3.5 hover:bg-surface-hover motion-safe:transition-colors cursor-pointer flex gap-3 text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus-ring ${!item.read ? 'bg-surface-highlight' : ''}`}
                  >
                    <div className="mt-1 shrink-0">
                      <span
                        className={`inline-block h-2 w-2 rounded-full ${
                          !item.read
                            ? item.priority === 'high'
                              ? 'bg-danger'
                              : 'bg-info'
                            : 'bg-border'
                        }`}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2 mb-0.5">
                        <p className={`text-xs font-semibold truncate ${!item.read ? 'text-text-primary' : 'text-text-secondary'}`}>
                          {item.title}
                        </p>
                        <span className="text-xs text-text-secondary shrink-0 font-mono">{item.time}</span>
                      </div>
                      <p className="text-xs text-text-secondary line-clamp-2 leading-relaxed">{item.description}</p>
                      <div className="mt-1.5 flex items-center gap-2">
                        <span className="text-xs px-1.5 py-0.5 rounded bg-input text-text-secondary border border-border font-medium">
                          {item.branch}
                        </span>
                        <span className="text-xs text-info-text font-medium">{item.category}</span>
                      </div>
                    </div>
                  </button>
                ))
              )}
            </div>

            <div className="p-2 border-t border-border bg-overlay">
              <Link
                href={TRAINER_ACCOUNT_NOTIFICATIONS_ROUTES.LIST}
                onClick={onClose}
                data-testid="trainer-notifications-view-all"
                className="min-h-11 flex items-center justify-center gap-1.5 w-full py-2 text-xs font-semibold text-primary-text hover:bg-surface-hover rounded-xl motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <span>{t('TEXT_VIEW_ALL_NOTIFICATIONS')}</span>
                <ChevronRight size={14} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
