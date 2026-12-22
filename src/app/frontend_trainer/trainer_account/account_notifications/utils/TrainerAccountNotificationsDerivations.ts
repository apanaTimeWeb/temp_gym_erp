// RESPONSIBILITY: Single owner for derived notification counts and filtered notification lists.
// DATA FLOW: Raw notifications + active filters -> pure derivations -> summary cards & list view.
import type {
  TrainerNotificationsCategoryCounts,
  TrainerNotificationsCategoryFilter,
  TrainerNotificationsReadFilter,
  TrainerNotificationsTrainerNotificationItem,
} from '@/app/frontend_trainer/trainer_account/account_notifications/types/TrainerAccountNotificationsNotificationsTypes';

/**
 * @description Computes per-category total and unread notification counts in one pass.
 * @dependencies Pure derivation from module notification item contracts.
 * @edge-case Maps notifications without an explicit type to SYSTEM to match UI badge rendering.
 */
export function deriveTrainerNotificationCategoryCounts(
  notifications: readonly TrainerNotificationsTrainerNotificationItem[],
): TrainerNotificationsCategoryCounts {
  const counts: TrainerNotificationsCategoryCounts = {
    MEMBER: { total: 0, unread: 0 },
    WORKOUT: { total: 0, unread: 0 },
    ATTENDANCE: { total: 0, unread: 0 },
    SYSTEM: { total: 0, unread: 0 },
  };
  for (const item of notifications) {
    const key = item.type ?? 'SYSTEM';
    counts[key].total += 1;
    if (item.unread) counts[key].unread += 1;
  }
  return counts;
}

/**
 * @description Filters loaded notifications by read status, category type, and normalized search text.
 * @dependencies Pure client filter over loaded server pages.
 * @edge-case Handles missing type safely by classifying untyped notifications under SYSTEM.
 */
export function filterTrainerNotifications(
  notifications: readonly TrainerNotificationsTrainerNotificationItem[],
  readFilter: TrainerNotificationsReadFilter,
  typeFilter: TrainerNotificationsCategoryFilter,
  rawSearch: string,
): TrainerNotificationsTrainerNotificationItem[] {
  const normalizedSearch = rawSearch.trim().toLowerCase();
  return notifications.filter((item) => {
    if (readFilter === 'unread' && !item.unread) return false;
    if (typeFilter !== 'ALL' && (item.type ?? 'SYSTEM') !== typeFilter) return false;
    if (normalizedSearch) {
      return (
        item.text.toLowerCase().includes(normalizedSearch) ||
        (item.type?.toLowerCase().includes(normalizedSearch) ?? false)
      );
    }
    return true;
  });
}
