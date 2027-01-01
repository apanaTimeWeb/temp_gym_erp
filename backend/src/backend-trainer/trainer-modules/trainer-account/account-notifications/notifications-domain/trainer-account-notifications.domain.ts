// RESPONSIBILITY: Pure domain model representing a trainer notification item with zero ORM imports (Rule 89).
// FLOW: Mapper converts RawTrainerNotificationRow -> TrainerNotificationDomain -> Wire DTO / RAG Markdown.

import type { TrainerNotificationType } from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-types/trainer-account-notifications.types';

/** Pure domain object isolating notification business rules from TypeORM entities. */
export class TrainerNotificationDomain {
  constructor(
    public readonly id: string,
    public readonly text: string,
    public readonly time: string,
    public readonly unread: boolean,
    public readonly type: TrainerNotificationType,
    public readonly severity: string,
  ) {}

  /** Evaluates whether the notification requires high-attention visual prominence. */
  isCritical(): boolean {
    return this.severity === 'CRITICAL';
  }
}
