"use client";
// RESPONSIBILITY: Root Admin shell. Owns only sidebar collapse, persistent header, global Admin feedback, and shell-level alerts.
// DATA FLOW: Next.js route/lifecycle or owning module entry → feature-local components/hooks/contracts → host integration boundary (admin_navigation/components/shell/AdminNavigationLayout.tsx)

import { useState, useEffect, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { ShieldAlert, LogOut } from 'lucide-react';
import AdminNavigationLayoutSidebar from '@/app/frontend_admin/admin_navigation/components/AdminNavigationLayoutSidebar';
import AdminNavigationLayoutHeader from '@/app/frontend_admin/admin_navigation/components/AdminNavigationLayoutHeader';
import AdminNavigationLayoutResponsiveTableProvider from '@/app/frontend_admin/admin_navigation/components/shell/AdminNavigationLayoutResponsiveTableProvider';
import { AdminNavigationLayoutDensityProvider } from '@/app/frontend_admin/admin_navigation/components/shell/AdminNavigationLayoutDensityProvider';
import AdminNavigationLayoutCommandPalette from '@/app/frontend_admin/admin_navigation/components/command_palette/AdminNavigationLayoutCommandPalette';
import AdminNavigationLayoutKeyboardShortcuts from '@/app/frontend_admin/admin_navigation/components/AdminNavigationLayoutKeyboardShortcuts';
import AdminShellPrint from '@/app/frontend_admin/admin_navigation/components/shell/AdminNavigationLayoutShellPrint.module.css';
import { ADMIN_NAVIGATION_ROUTES } from '@/app/frontend_admin/admin_navigation/config/admin_navigation_shell.url_config';
import type { AdminNavigationLayoutProps } from '@/app/frontend_admin/admin_navigation/types/AdminNavigationLayoutPropsTypes';

const GHOST_GYM_KEY = 'ghost_login_gym_name';
const GHOST_EVENT = 'admin-ghost-login-change';

function subscribeGhostGym(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => undefined;
  window.addEventListener('storage', callback);
  window.addEventListener(GHOST_EVENT, callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(GHOST_EVENT, callback);
  };
}

function getGhostGymSnapshot(): string | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage.getItem(GHOST_GYM_KEY) : null;
  } catch {
    return null;
  }
}

/**
 * AdminNavigationLayout renders the admin layout UI surface and coordinates only the state or handlers required by its owning module.
 * @remarks Business behavior remains inside the feature module and semantic theme tokens are consumed at the JSX boundary.
 */
export default function AdminNavigationLayout({ children, headerContextSlot }: AdminNavigationLayoutProps) {
  const t = useTranslations();
  const [isCollapsed, setIsCollapsed] = useState(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
    return window.matchMedia('(min-width: 768px) and (max-width: 1023px)').matches;
  });
  const ghostGymName = useSyncExternalStore(subscribeGhostGym, getGhostGymSnapshot, () => null);
  const router = useRouter();

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const tabletQuery = window.matchMedia('(min-width: 768px) and (max-width: 1023px)');
    const handleTabletChange = (event: MediaQueryListEvent) => setIsCollapsed(event.matches);
    tabletQuery.addEventListener('change', handleTabletChange);
    return () => tabletQuery.removeEventListener('change', handleTabletChange);
  }, []);

  const handleExitGhostLogin = () => {
    try {
      localStorage.removeItem('ghost_login_tenant_id');
      localStorage.removeItem(GHOST_GYM_KEY);
      localStorage.removeItem('ghost_login_gym_code');
      window.dispatchEvent(new Event(GHOST_EVENT));
    } catch {
      // safe fallback
    }
    router.push(ADMIN_NAVIGATION_ROUTES.superadminGyms);
  };

  return (
    <AdminNavigationLayoutDensityProvider>
      <div className={`${AdminShellPrint.adminShellRoot} min-h-screen bg-page text-text-primary trainer-aurora-canvas`} data-admin-shell>
        {ghostGymName && (
          <aside
            role="status"
            aria-live="polite"
            className="sticky top-0 z-50 flex flex-wrap items-center justify-between gap-3 bg-warning-bg border-b border-border px-4 py-2 text-xs font-semibold text-warning-text shadow-card"
            data-testid="admin-ghost-login-banner"
          >
            <div className="flex items-center gap-2 min-w-0">
              <ShieldAlert size={18} strokeWidth={2} className="shrink-0 text-warning-text" aria-hidden="true" />
              <span className="truncate">
                {t('admin_navigation.AdminNavigationLayoutHeader.ghostLoginBannerPrefix')} <strong>{ghostGymName}</strong>
              </span>
            </div>
            <button
              type="button"
              onClick={handleExitGhostLogin}
              className="inline-flex min-h-11 min-w-11 shrink-0 items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-1 text-xs font-bold text-text-primary shadow-card motion-safe:transition-all hover:bg-surface-hover motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              data-testid="admin-exit-ghost-login-btn"
            >
              <LogOut size={18} strokeWidth={2} aria-hidden="true" />
              <span>{t('admin_navigation.AdminNavigationLayoutHeader.exitImpersonation')}</span>
            </button>
          </aside>
        )}
        <div data-admin-shell-header><AdminNavigationLayoutHeader headerContextSlot={headerContextSlot} isSidebarCollapsed={isCollapsed} /></div>
        <AdminNavigationLayoutSidebar isCollapsed={isCollapsed} setIsCollapsed={setIsCollapsed} />
        <main data-admin-shell-main className={`min-h-screen min-w-0 overflow-x-clip pt-16 motion-safe:transition-all motion-safe:duration-base ${isCollapsed ? 'md:ms-15' : 'md:ms-60'}`}>
          {children}
        </main>
        <AdminNavigationLayoutResponsiveTableProvider />
        <div data-admin-shell-command-palette><AdminNavigationLayoutCommandPalette /></div>
        <AdminNavigationLayoutKeyboardShortcuts />
      </div>
    </AdminNavigationLayoutDensityProvider>
  );
}
