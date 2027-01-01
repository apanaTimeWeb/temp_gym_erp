// RESPONSIBILITY: Central TypeScript contracts for wire payloads, repository filters, and audit/event inputs.
// FLOW: Shared strictly within manager-communications/communications-automations (zero sibling imports).

import type {
  CommAutomationChannel,
  CommAutomationType,
} from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-repositories/communication-automation.entity';
import type { PaginationMeta } from '@/core/types/pagination.types';

/** Canonical JSON wire shape matching frontend commAutomationSchema 1:1. */
export interface CommAutomationWire {
  readonly id: string;
  readonly type: CommAutomationType;
  readonly title: string;
  readonly description: string;
  readonly enabled: boolean;
  readonly channel: CommAutomationChannel;
  readonly messageTemplate: string;
  readonly sendTime: string;
}

/** Delete confirmation wire payload. */
export interface CommAutomationDeleteResultWire {
  readonly id: string;
}

/** Controller result unwrapped by ResponseInterceptor into ApiSuccess<CommAutomationWire[]> + meta. */
export interface CommAutomationListServiceResult {
  readonly data: CommAutomationWire[];
  readonly meta: PaginationMeta;
}

/** Scoped repository filter input for paginated automation rules queries. */
export interface CommAutomationListFilterInput {
  readonly gymId: string;
  readonly branchId: string;
  readonly type?: CommAutomationType;
  readonly channel?: CommAutomationChannel;
  readonly enabled?: boolean;
  readonly sortKey: string;
  readonly sortDir: 'asc' | 'desc';
  readonly page: number;
  readonly limit: number;
}

/** Input contract for transactional events_outbox + redacted audit_logs writes. */
export interface CommAutomationAuditEventInput {
  readonly eventName: string;
  readonly gymId: string;
  readonly branchId: string;
  readonly aggregateId: string;
  readonly actorId: string;
  readonly actorRole: string;
  readonly correlationId: string;
  readonly oldValue: Record<string, unknown> | null;
  readonly newValue: Record<string, unknown> | null;
  readonly eventPayload: Record<string, unknown>;
}
