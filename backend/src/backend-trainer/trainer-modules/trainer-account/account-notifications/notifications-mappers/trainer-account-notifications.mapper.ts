// RESPONSIBILITY: Maps raw TENANT_DB.notifications SQL rows into pure domain model and safe FE wire DTOs (Rules 70, 71, 89).
// FLOW: ReadRepository / WriteRepository -> RawTrainerNotificationRow -> toDomain() -> toWireItem().

import { TRAINER_NOTIFICATIONS_DEFAULTS } from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-constants/trainer-account-notifications.constants';
import { TrainerNotificationDomain } from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-domain/trainer-account-notifications.domain';

import type {
  RawTrainerNotificationRow,
  TrainerNotificationItemWireData,
} from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-types/trainer-account-notifications.types';

/** Converts SQL timestamp into canonical UTC ISO-8601 string (Rule 71). */
function toIsoUtc(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

/** Combines non-empty title and body cleanly without duplicate text. */
function formatNotificationText(title: string, body: string): string {
  const safeTitle = title.trim();
  const safeBody = body.trim();
  if (!safeTitle) {
    return safeBody;
  }
  if (!safeBody || safeTitle === safeBody) {
    return safeTitle;
  }
  return `${safeTitle} — ${safeBody}`;
}

/** Pure mapper isolating SQL row layout from domain and HTTP layers. */
export const TrainerAccountNotificationsMapper = {
  /** Maps raw TENANT_DB.notifications row into pure TrainerNotificationDomain object. */
  toDomain(row: RawTrainerNotificationRow): TrainerNotificationDomain {
    return new TrainerNotificationDomain(
      row.id,
      formatNotificationText(row.title, row.body),
      toIsoUtc(row.created_at),
      row.read_at === null,
      TRAINER_NOTIFICATIONS_DEFAULTS.TYPE,
      row.severity,
    );
  },

  /** Serializes domain notification into wire DTO matching FE Zod item schema 1:1. */
  toWireItem(domain: TrainerNotificationDomain): TrainerNotificationItemWireData {
    return {
      id: domain.id,
      text: domain.text,
      time: domain.time,
      unread: domain.unread,
      type: domain.type,
      metadata: { severity: domain.severity },
    };
  },
};
