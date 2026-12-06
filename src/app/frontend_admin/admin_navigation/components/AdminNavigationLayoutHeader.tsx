"use client";
// RESPONSIBILITY: Renders the persistent fixed Admin shell header, aligned to the Trainer Obsidian + Electric Orange aesthetic with interactive notifications dropdown.
// DATA FLOW: Next.js route/lifecycle or owning module entry → feature-local components/hooks/contracts → host integration boundary (admin_navigation/components/AdminNavigationLayoutHeader.tsx)

import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Bell, Building2, ChevronRight, CircleHelp, Menu, Search } from 'lucide-react';
import { ThemeToggle } from '@/components/ThemeToggle';
import AdminNavigationLayoutDensityToggle from '@/app/frontend_admin/admin_navigation/components/AdminNavigationLayoutDensityToggle';
import type { AdminNavigationLayoutProps } from '@/app/frontend_admin/admin_navigation/types/AdminNavigationLayoutPropsTypes';
import AdminNavigationLayoutHeaderProfile from '@/app/frontend_admin/admin_navigation/components/AdminNavigationLayoutHeaderProfile';
import { AdminNavigationLayoutRouteHeaderConfig } from '@/app/frontend_admin/admin_navigation/utils/AdminNavigationLayoutRouteHeaderConfig';
import { AdminNavigationLayoutUrlConfig } from '@/app/frontend_admin/admin_navigation/config/admin_navigation_shell.url_config';

interface AdminHeaderNotificationItem {
  id: string;
  title: string;
  description: string;
  time: string;
  category: string;
  priority: 'high' | 'medium' | 'info';
  read: boolean;
  branch: string;
}

const DEFAULT_ADMIN_HEADER_NOTIFICATIONS: AdminHeaderNotificationItem[] = [
  {
    id: 'adm-notif-1',
    title: 'Branch Renewal Target Milestone',
    description: 'Andheri East branch reached 92% monthly renewal collections.',
    time: '12m ago',
    category: 'Revenue',
    priority: 'info',
    read: false,
    branch: 'Andheri East',
  },
  {
    id: 'adm-notif-2',
    title: 'Pending Staff Payout Batch',
    description: '4 trainer commission settlements are awaiting final owner approval.',
    time: '40m ago',
    category: 'Finance',
    priority: 'high',
    read: false,
    branch: 'All Branches',
  },
  {
    id: 'adm-notif-3',
    title: 'Subscription Invoice Generated',
    description: 'Monthly SaaS platform statement is ready for review in Billing.',
    time: '3h ago',
    category: 'Billing',
    priority: 'medium',
    read: true,
    branch: 'Headquarters',
  },
];

export default function AdminNavigationLayoutHeader({
  headerContextSlot,
  isSidebarCollapsed = false,
}: Pick<AdminNavigationLayoutProps, 'headerContextSlot'> & { isSidebarCollapsed?: boolean }) {
  const t = useTranslations();
  const pathname = usePathname();
  const { titleKey, subtitleKey } = AdminNavigationLayoutRouteHeaderConfig(pathname);
  const titleText = t(`admin_navigation.AdminRouteHeaders.${titleKey}`);
  const subtitleText = t(`admin_navigation.AdminRouteHeaders.${subtitleKey}`);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState<AdminHeaderNotificationItem[]>(DEFAULT_ADMIN_HEADER_NOTIFICATIONS);
  const notificationsRef = useRef<HTMLDivElement>(null);
  const unreadCount = notifications.filter((item) => !item.read).length;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (notificationsRef.current && !notificationsRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setShowNotifications(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const notificationsHref = '/frontend_admin/admin_communication/communication_notifications_center';

  return (
    <header
      data-admin-shell-header
      className={`fixed top-0 right-0 left-0 ${isSidebarCollapsed ? 'md:left-[60px]' : 'md:left-60'} z-30 h-16 bg-header-translucent backdrop-blur-md bg-gradient-to-r from-[#0B0F19]/95 via-[#11182A]/95 to-[#19132B]/95 border-b border-orange-500/25 px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4 text-white shadow-[0_4px_24px_rgba(0,0,0,0.35)] motion-safe:transition-all motion-safe:duration-base`}
    >
      <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
        <button
          type="button"
          className="md:hidden min-h-11 min-w-11 shrink-0 inline-flex items-center justify-center text-orange-400 bg-orange-500/15 hover:bg-orange-500/25 rounded-xl border border-orange-500/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary motion-safe:transition-all motion-safe:duration-base motion-safe:active:scale-95"
          onClick={() => window.dispatchEvent(new Event('toggle-sidebar'))}
          aria-label={t('admin_navigation.AdminNavigationLayoutHeader.text_8b9b1bbd66')}
          data-testid="admin_navigation-admin-header-sidebar-toggle"
        >
          <Menu size={18} strokeWidth={2} aria-hidden="true" />
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="hidden sm:inline-flex items-center justify-center w-6 h-6 rounded-md border border-orange-500/35 bg-orange-500/15 text-[#FF5A1F] shrink-0 shadow-[0_2px_10px_rgba(255,90,31,0.22)]"
              aria-hidden="true"
            >
              <Building2 size={13} strokeWidth={2.2} />
            </span>
            <h1 className="text-sm sm:text-[15px] font-semibold tracking-tight text-white truncate">{titleText}</h1>
            <span className="hidden sm:inline-flex items-center rounded-md border border-cyan-400/35 bg-cyan-500/15 px-2 py-0.5 text-[10px] font-semibold text-cyan-300 shrink-0 shadow-[0_2px_8px_rgba(34,211,238,0.16)]">
              Owner HQ
            </span>
          </div>
          {subtitleText && (
            <p className="hidden sm:block text-[11px] text-slate-300/80 truncate mt-0.5 sm:ps-8">{subtitleText}</p>
          )}
        </div>
      </div>
      <div className="flex min-w-0 shrink-0 items-center gap-1.5 sm:gap-2.5">
        <div className="hidden md:block">{headerContextSlot}</div>
        <button
          type="button"
          onClick={() => window.dispatchEvent(new Event('open-admin-command-palette'))}
          className="min-h-10 min-w-10 inline-flex items-center justify-center rounded-xl border border-violet-400/35 bg-violet-500/15 text-violet-300 hover:bg-violet-500/25 hover:border-violet-400/60 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary motion-safe:transition-all motion-safe:duration-base motion-safe:active:scale-95 shadow-[0_2px_10px_rgba(139,92,246,0.18)]"
          aria-label={t('admin_navigation.AdminNavigationLayoutKeyboardShortcuts.openCommandPalette')}
          title={t('admin_navigation.AdminNavigationLayoutKeyboardShortcuts.openCommandPalette')}
          data-testid="admin_navigation-admin-header-command-palette-open"
        >
          <Search size={18} strokeWidth={2} aria-hidden="true" />
        </button>

        <div
          ref={notificationsRef}
          className="relative"
          onMouseEnter={() => setShowNotifications(true)}
          onMouseLeave={() => setShowNotifications(false)}
        >
          <Link
            href={notificationsHref}
            aria-label={t('admin_navigation.AdminRouteHeaders.route_admin_notifications_title')}
            aria-expanded={showNotifications}
            aria-haspopup="true"
            title={t('admin_navigation.AdminRouteHeaders.route_admin_notifications_title')}
            onClick={(event) => {
              if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
                event.preventDefault();
                setShowNotifications((prev) => !prev);
              }
            }}
            className="relative min-h-10 min-w-10 inline-flex items-center justify-center rounded-xl border border-sky-400/35 bg-sky-500/15 text-sky-300 hover:bg-sky-500/25 hover:border-sky-400/60 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary motion-safe:transition-all motion-safe:duration-base motion-safe:active:scale-95 shadow-[0_2px_10px_rgba(56,189,248,0.18)]"
            data-testid="admin_navigation-admin-header-notifications-link"
          >
            <Bell size={18} strokeWidth={2} aria-hidden="true" />
            {unreadCount > 0 && (
              <span className="absolute top-2 end-2 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-[#0E1525] shadow-[0_0_8px_rgba(244,63,94,0.9)]" aria-hidden="true" />
            )}
          </Link>

          {showNotifications && (
            <div className="pt-2 absolute end-0 top-full z-50">
              <div
                role="region"
                aria-label="Notifications Dropdown"
                className="w-80 sm:w-88 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-sky-500/35 bg-[#0E1526]/98 backdrop-blur-2xl shadow-[0_20px_48px_rgba(0,0,0,0.82)] overflow-hidden text-white"
              >
                <div className="flex items-center justify-between px-4 py-3 border-b border-sky-500/20 bg-sky-950/35">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-xs uppercase tracking-wider text-white">Notifications</span>
                    {unreadCount > 0 ? (
                      <span className="rounded-full bg-sky-500/20 border border-sky-400/40 px-2 py-0.5 text-[10px] font-semibold text-sky-300">
                        {unreadCount} New
                      </span>
                    ) : (
                      <span className="rounded-full bg-slate-800 border border-slate-700 px-2 py-0.5 text-[10px] font-medium text-slate-400">
                        All caught up
                      </span>
                    )}
                  </div>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={() => setNotifications((prev) => prev.map((item) => ({ ...item, read: true })))}
                      className="text-[11px] font-semibold text-sky-400 hover:text-sky-300 transition-colors cursor-pointer"
                    >
                      Mark all read
                    </button>
                  )}
                </div>

                <div className="max-h-72 overflow-y-auto divide-y divide-white/[0.06]">
                  {notifications.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setNotifications((prev) => prev.map((n) => (n.id === item.id ? { ...n, read: true } : n)))}
                      className={`w-full p-3.5 hover:bg-white/[0.05] transition-colors cursor-pointer flex gap-3 text-left ${!item.read ? 'bg-sky-500/[0.06]' : ''}`}
                    >
                      <div className="mt-1 shrink-0">
                        <span
                          className={`inline-block h-2 w-2 rounded-full ${
                            !item.read
                              ? item.priority === 'high'
                                ? 'bg-rose-400 shadow-[0_0_8px_rgba(251,113,133,0.75)]'
                                : 'bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.75)]'
                              : 'bg-slate-600'
                          }`}
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2 mb-0.5">
                          <p className={`text-xs font-semibold truncate ${!item.read ? 'text-white' : 'text-slate-300'}`}>{item.title}</p>
                          <span className="text-[10px] text-slate-400 shrink-0 font-mono">{item.time}</span>
                        </div>
                        <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">{item.description}</p>
                        <div className="mt-1.5 flex items-center gap-2">
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800/90 text-slate-300 border border-slate-700/70 font-medium">{item.branch}</span>
                          <span className="text-[10px] text-sky-400/90 font-medium">{item.category}</span>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>

                <div className="p-2 border-t border-sky-500/20 bg-sky-950/25">
                  <Link
                    href={notificationsHref}
                    onClick={() => setShowNotifications(false)}
                    className="flex items-center justify-center gap-1.5 w-full py-2 text-xs font-semibold text-sky-300 hover:text-white hover:bg-sky-500/20 rounded-xl transition-all"
                  >
                    <span>View All Notifications</span>
                    <ChevronRight size={13} aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="hidden sm:block"><AdminNavigationLayoutDensityToggle /></div>
        <button
          type="button"
          onClick={() => window.dispatchEvent(new Event('open-admin-shortcut-help'))}
          className="hidden sm:inline-flex min-h-10 min-w-10 items-center justify-center rounded-xl border border-emerald-400/35 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25 hover:border-emerald-400/60 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary motion-safe:transition-all motion-safe:duration-base motion-safe:active:scale-95 shadow-[0_2px_10px_rgba(16,185,129,0.16)]"
          aria-label={t('admin_navigation.AdminNavigationLayoutKeyboardShortcuts.showHelp')}
          title={t('admin_navigation.AdminNavigationLayoutKeyboardShortcuts.showHelp')}
          data-testid="admin_navigation-admin-header-shortcut-help-open"
        >
          <CircleHelp size={18} strokeWidth={2} aria-hidden="true" />
        </button>
        <ThemeToggle />
        <AdminNavigationLayoutHeaderProfile
          profileHref={AdminNavigationLayoutUrlConfig.PAGES.PROFILE}
          settingsHref={AdminNavigationLayoutUrlConfig.PAGES.SETTINGS}
        />
      </div>
    </header>
  );
}
