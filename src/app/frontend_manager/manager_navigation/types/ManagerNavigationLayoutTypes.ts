// RESPONSIBILITY: Defines all TypeScript prop interfaces for MANAGER layout shell components (Header, Sidebar). Single source of truth for layout prop contracts.

export interface ManagerNavigationSidebarProps {
  isCollapsed: boolean;
  setIsCollapsed: (v: boolean) => void;
  isMobileOpen?: boolean;
  setIsMobileOpen?: (v: boolean) => void;
}

export interface ManagerHeaderNotificationItem {
  id: string;
  title: string;
  description: string;
  time: string;
  category: string;
  priority: 'high' | 'medium' | 'info';
  read: boolean;
  branch?: string;
}

export interface ManagerNavigationHeaderProps {
  title?: string;
  subtitle?: string;
  branchName?: string;
  notifications?: ManagerHeaderNotificationItem[];
  onMarkNotificationRead?: (id: string) => void;
  onMarkAllNotificationsRead?: () => void;
  isSidebarCollapsed?: boolean;
  isMobileSidebarOpen?: boolean;
  isMobileViewport?: boolean;
  onToggleSidebar?: () => void;
  onOpenCommandPalette?: () => void;
}
