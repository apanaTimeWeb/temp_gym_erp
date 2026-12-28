// RESPONSIBILITY: Local domain and wire types for library-diet-plans (Rules 0H, 82A).
import type { PaginationMeta } from '@/core/types/pagination.types';

export interface DietMealObjectWire {
  readonly time?: string;
  readonly name?: string;
  readonly calories?: number;
  readonly items?: string;
  readonly description?: string;
  readonly foods?: string[];
}

export type DietMealWire = string | DietMealObjectWire;

export interface DietPlanWire {
  readonly id: string;
  readonly name: string;
  readonly goal: string;
  readonly calories?: number;
  readonly protein?: number;
  readonly carbs?: number;
  readonly fats?: number;
  readonly description?: string;
  readonly meals: DietMealWire[];
  readonly isActive: boolean;
  readonly deletionRequested: boolean;
  readonly deletionReason?: string;
  readonly createdBy?: string;
}

export interface DietPlanDeleteResultWire {
  readonly id: string;
}

export interface DietPlanListFilter {
  readonly gymId: string;
  readonly page: number;
  readonly limit: number;
  readonly search?: string;
  readonly goal?: string;
  readonly deletionRequested?: boolean;
}

export interface DietPlanListServiceResult {
  readonly data: {
    readonly dietPlans: DietPlanWire[];
    readonly total: number;
  };
  readonly meta: PaginationMeta;
}

export interface DietPlanAuditEventInput {
  readonly eventName: string;
  readonly gymId: string;
  readonly branchId: string | null;
  readonly aggregateId: string;
  readonly actorId: string;
  readonly actorRole: string;
  readonly correlationId: string;
  readonly oldValue: Record<string, unknown> | null;
  readonly newValue: Record<string, unknown> | null;
  readonly eventPayload: Record<string, unknown>;
}
