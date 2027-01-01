// RESPONSIBILITY: Pure framework-free domain model and PG error helpers for communications-automations (Rule 89).
// FLOW: Repositories/Services -> pure domain rules (zero TypeORM/NestJS imports).

import { CommAutomationType } from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-constants/manager-communications-automations.constants';

import type { CommAutomationChannel } from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-constants/manager-communications-automations.constants';

/** Pure domain model decoupled from ORM entity decorators (Rule 89). */
export interface CommAutomationDomainModel {
  readonly id: string;
  readonly gymId: string;
  readonly branchId: string;
  readonly type: CommAutomationType;
  readonly templateId: string | null;
  readonly title: string;
  readonly description: string;
  readonly channel: CommAutomationChannel;
  readonly messageTemplate: string;
  readonly sendTime: string;
  readonly enabled: boolean;
  readonly updatedById: string | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

/** Normalizes persisted trigger_event string into typed CommAutomationType enum. */
export function normalizeAutomationType(raw: string): CommAutomationType {
  return raw === CommAutomationType.ANNIVERSARY
    ? CommAutomationType.ANNIVERSARY
    : CommAutomationType.BIRTHDAY;
}

/** Checks PostgreSQL unique constraint violation error code `23505`. */
export function isPgUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const candidate = error as { code?: unknown; driverError?: { code?: unknown } };
  return candidate.code === '23505' || candidate.driverError?.code === '23505';
}
