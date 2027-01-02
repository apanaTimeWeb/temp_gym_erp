'use client';
// RESPONSIBILITY: Member Portal shared shell layout with semantic tokens, EN/HI navigation, and canonical logout + cache clear (Rule 23).
import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import {
  CalendarCheck,
  CreditCard,
  Dumbbell,
  LayoutDashboard,
  LogOut,
  ShieldCheck,
  User,
} from 'lucide-react';

import { logout } from '@/lib/api';

const NAV_ITEMS = [
  { href: '/frontend_member/member_dashboard/dashboard_overview', key: 'DASHBOARD', icon: LayoutDashboard },
  { href: '/frontend_member/member_membership/membership_overview', key: 'MEMBERSHIP', icon: ShieldCheck },
  { href: '/frontend_member/member_attendance/attendance_history', key: 'ATTENDANCE', icon: CalendarCheck },
  { href: '/frontend_member/member_bookings/bookings_overview', key: 'BOOKINGS', icon: Dumbbell },
  { href: '/frontend_member/member_payments/payments_history', key: 'PAYMENTS', icon: CreditCard },
  { href: '/frontend_member/member_profile/profile_settings', key: 'PROFILE', icon: User },
] as const;

export default function MemberPortalLayout({ children }: { children: ReactNode }) {
  const t = useTranslations('MEMBER_NAVIGATION');
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const [signingOut, setSigningOut] = useState(false);

  const handleSignOut = async (): Promise<void> => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      queryClient.clear();
      await logout();
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <div className="min-h-screen bg-page text-text-primary flex flex-col md:flex-row">
      <aside className="w-full md:w-64 shrink-0 bg-card border-b md:border-b-0 md:border-e border-border flex flex-col">
        <div className="px-5 py-4 border-b border-border flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-primary text-on-primary flex items-center justify-center font-extrabold text-sm">
              SG
            </div>
            <div>
              <p className="text-sm font-bold text-text-primary">{t('BRAND')}</p>
              <p className="text-xs uppercase tracking-wider text-secondary">{t('SUBTITLE')}</p>
            </div>
          </div>
          <button
            type="button"
            disabled={signingOut}
            onClick={() => void handleSignOut()}
            aria-label={t('SIGN_OUT')}
            className="md:hidden min-h-11 min-w-11 inline-flex items-center justify-center rounded-xl border border-border text-secondary hover:text-danger-text hover:bg-danger-bg motion-safe:transition-colors disabled:opacity-50"
          >
            <LogOut size={17} aria-hidden="true" />
          </button>
        </div>
        <nav className="flex md:flex-col gap-1 p-3 overflow-x-auto" aria-label={t('NAV_ARIA')}>
          {NAV_ITEMS.map(({ href, key, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? 'page' : undefined}
                className={`min-h-11 inline-flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium whitespace-nowrap motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
                  active
                    ? 'bg-primary-subtle text-primary-text border border-primary'
                    : 'text-secondary hover:text-text-primary hover:bg-surface-hover'
                }`}
              >
                <Icon size={17} aria-hidden="true" />
                <span>{t(key)}</span>
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto p-3 border-t border-border hidden md:block">
          <button
            type="button"
            disabled={signingOut}
            onClick={() => void handleSignOut()}
            data-testid="member-sign-out-btn"
            className="min-h-11 inline-flex w-full items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-secondary hover:text-danger-text hover:bg-danger-bg motion-safe:transition-colors disabled:opacity-50 cursor-pointer"
          >
            <LogOut size={17} aria-hidden="true" />
            <span>{signingOut ? t('SIGNING_OUT') : t('SIGN_OUT')}</span>
          </button>
        </div>
      </aside>
      <main className="flex-1 min-w-0 p-4 sm:p-6">{children}</main>
    </div>
  );
}
