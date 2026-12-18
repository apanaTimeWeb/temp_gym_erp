// RESPONSIBILITY: Renders the accessible notifications trigger link and dropdown preview menu inside ManagerNavigationHeader.
'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import { Bell, ChevronRight } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { MANAGER_HEADER_NAVIGATION } from '@/app/frontend_manager/manager_navigation/constants/ManagerNavigationHeaderNavigationConfig';
import type { ManagerHeaderNotificationItem } from '@/app/frontend_manager/manager_navigation/types/ManagerNavigationLayoutTypes';

interface ManagerNavigationHeaderNotificationsMenuProps {
  notifications: ManagerHeaderNotificationItem[];
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
}

export default function ManagerNavigationHeaderNotificationsMenu({
  notifications,
  onMarkRead,
  onMarkAllRead,
}: ManagerNavigationHeaderNotificationsMenuProps) {
  const t = useTranslations('MANAGER_SHELL');
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((item) => !item.read).length;

  return (
    <div
      ref={containerRef}
      className="relative"
      onMouseEnter={() => setIsOpen(true)}
      onMouseLeave={() => setIsOpen(false)}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && isOpen) {
          event.preventDefault();
          setIsOpen(false);
          containerRef.current?.querySelector<HTMLElement>('a')?.focus();
        }
      }}
    >
      <Link
        data-testid="manager_navigation-header-link-notifications"
        href={MANAGER_HEADER_NAVIGATION.notifications}
        aria-label={t('COPY_OPEN_NOTIFICATIONS')}
        aria-expanded={isOpen}
        aria-haspopup="true"
        onClick={(event) => {
          if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
            event.preventDefault();
            setIsOpen((prev) => !prev);
          }
        }}
        className="relative inline-flex h-11 w-11 items-center justify-center rounded-xl border border-info/30 bg-info-bg text-info-text hover:bg-surface-hover hover:text-text-primary shadow-card motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
      >
        <Bell size={18} strokeWidth={2} aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="absolute end-2 top-2 h-2 w-2 rounded-full bg-danger ring-2 ring-header" aria-hidden="true" />
        )}
      </Link>

      {isOpen && (
        <div className="manager-header-dropdown absolute end-0 top-full z-30 pt-2">
          <div
            role="region"
            aria-label={t('TEXT_NOTIFICATIONS_DROPDOWN')}
            className="w-80 sm:w-88 max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-2xl border border-border bg-popover text-text-primary shadow-popover"
          >
            <div className="flex items-center justify-between border-b border-border bg-card px-4 py-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-text-primary">{t('NAV_NOTIFICATIONS')}</span>
                {unreadCount > 0 ? (
                  <span className="rounded-full border border-info/30 bg-info-bg px-2 py-0.5 text-[10px] font-semibold text-info-text">
                    {t('TEXT_NEW_COUNT', { count: unreadCount })}
                  </span>
                ) : (
                  <span className="rounded-full border border-border bg-page px-2 py-0.5 text-[10px] font-medium text-text-secondary">
                    {t('TEXT_ALL_CAUGHT_UP')}
                  </span>
                )}
              </div>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={onMarkAllRead}
                  className="min-h-11 inline-flex items-center px-2 text-xs font-semibold text-info-text hover:text-text-primary motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded-lg cursor-pointer"
                >
                  {t('TEXT_MARK_ALL_READ')}
                </button>
              )}
            </div>

            {notifications.length > 0 ? (
              <div className="max-h-72 overflow-y-auto divide-y divide-border">
                {notifications.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onMarkRead(item.id)}
                    className={`flex min-h-11 w-full gap-3 p-3.5 text-start hover:bg-surface-hover motion-safe:transition-colors cursor-pointer ${!item.read ? 'bg-info-bg/40' : ''}`}
                  >
                    <div className="mt-1 shrink-0">
                      <span
                        className={`inline-block h-2 w-2 rounded-full ${
                          !item.read
                            ? item.priority === 'high'
                              ? 'bg-danger'
                              : 'bg-info'
                            : 'bg-text-disabled'
                        }`}
                        aria-hidden="true"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="mb-0.5 flex items-center justify-between gap-2">
                        <p className={`truncate text-xs font-semibold ${!item.read ? 'text-text-primary' : 'text-text-secondary'}`}>{item.title}</p>
                        <span className="shrink-0 font-mono text-[10px] text-text-secondary">{item.time}</span>
                      </div>
                      <p className="line-clamp-2 text-[11px] leading-relaxed text-text-secondary">{item.description}</p>
                      <div className="mt-1.5 flex items-center gap-2">
                        {item.branch && (
                          <span className="rounded border border-border bg-page px-1.5 py-0.5 text-[10px] font-medium text-text-secondary">{item.branch}</span>
                        )}
                        <span className="text-[10px] font-medium text-info-text">{item.category}</span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="px-4 py-6 text-center text-xs text-text-secondary" role="status">
                {t('TEXT_NO_NOTIFICATIONS')}
              </div>
            )}

            <div className="border-t border-border bg-card p-2">
              <Link
                href={MANAGER_HEADER_NAVIGATION.notifications}
                onClick={() => setIsOpen(false)}
                className="flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-info-text hover:bg-surface-hover hover:text-text-primary motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <span>{t('TEXT_VIEW_ALL_NOTIFICATIONS')}</span>
                <ChevronRight size={13} className="rtl:rotate-180" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
