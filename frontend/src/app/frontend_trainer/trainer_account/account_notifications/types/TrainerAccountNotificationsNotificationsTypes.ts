// RESPONSIBILITY: TypeScript types for the Trainer Notifications module.
import type { ReactNode } from 'react';

import { TRAINER_NOTIFICATIONS_TYPE_IDS } from '@/app/frontend_trainer/trainer_account/account_notifications/utils/TrainerAccountNotificationsNotificationsConstants';

export type TrainerNotificationsTrainerNotificationType = (typeof TRAINER_NOTIFICATIONS_TYPE_IDS)[number];
export type TrainerNotificationsReadFilter = 'all' | 'unread';
export type TrainerNotificationsCategoryFilter = 'ALL' | TrainerNotificationsTrainerNotificationType;

export interface TrainerNotificationsListQueryFilters {
  readonly filter?: TrainerNotificationsReadFilter;
  readonly type?: TrainerNotificationsCategoryFilter;
  readonly search?: string;
}

export interface TrainerNotificationsQueryTenantScope {
  readonly tenantId: string | null;
  readonly branchId?: string | null;
  readonly userId: string | null;
}

export interface TrainerNotificationsPaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface TrainerNotificationsCategoryStats {
  total: number;
  unread: number;
}

export type TrainerNotificationsCategoryCounts = Record<
  TrainerNotificationsTrainerNotificationType,
  TrainerNotificationsCategoryStats
>;

export interface TrainerNotificationsTrainerNotificationItem {
  id: string;
  text: string;
  time: string;
  unread: boolean;
  type?: TrainerNotificationsTrainerNotificationType;
  actionUrl?: string;
  relatedEntityId?: string;
  relatedEntityType?: string;
  metadata?: Record<string, unknown>;
}

export interface TrainerNotificationsApiResponse {
  notifications: TrainerNotificationsTrainerNotificationItem[];
  total?: number;
  meta?: TrainerNotificationsPaginationMeta;
}

export interface TrainerNotificationsNotificationPreferences {
  email: boolean;
  push: boolean;
  sms: boolean;
  sessionReminders: boolean;
  memberUpdates: boolean;
}

export interface TrainerAccountNotificationsCategorySummaryProps {
  categoryCounts: TrainerNotificationsCategoryCounts;
  typeFilter: TrainerNotificationsCategoryFilter;
  onToggleTypeFilter: (type: TrainerNotificationsTrainerNotificationType) => void;
}

export interface TrainerAccountNotificationsToolbarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  typeFilter: TrainerNotificationsCategoryFilter;
  onTypeFilterChange: (value: TrainerNotificationsCategoryFilter) => void;
  readFilter: TrainerNotificationsReadFilter;
  onReadFilterChange: (value: TrainerNotificationsReadFilter) => void;
  totalCount: number;
  unreadCount: number;
  hasActiveFilters: boolean;
  onClearFilters: () => void;
}

export interface TrainerAccountNotificationsSectionErrorBoundaryProps {
  children: ReactNode;
  sectionName: string;
  route: string;
}

export interface TrainerAccountNotificationsSectionErrorBoundaryState {
  hasError: boolean;
  errorDigest?: string;
}
