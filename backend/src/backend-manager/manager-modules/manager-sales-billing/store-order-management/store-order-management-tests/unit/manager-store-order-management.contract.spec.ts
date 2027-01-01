// RESPONSIBILITY: Contract tests for 8-state scenarios, sort allowlist, date guard, mapper & RAG markdown (Rules 89, 109, 117).
// FLOW: Jest -> asserts offline invariants without requiring live PostgreSQL or Redis.

import {
  assertValidOrderDateRange,
  escapeOrderLikePattern,
  isValidOrderCivilDate,
  resolveOrderSortSql,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-order-management/store-order-management-domain/manager-store-order-management.domain';
import { StoreOrderInvalidDateRangeException } from '@/backend-manager/manager-modules/manager-sales-billing/store-order-management/store-order-management-exceptions/manager-store-order-management.exceptions';
import {
  mapStoreOrderDetailToRag,
  mapStoreOrdersListToRag,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-order-management/store-order-management-mappers/manager-store-order-management-rag.mapper';
import {
  toStoreOrderDomain,
  toStoreOrderWire,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-order-management/store-order-management-mappers/manager-store-order-management.mapper';
import { STORE_ORDER_MOCK_SCENARIOS } from '@/backend-manager/manager-modules/manager-sales-billing/store-order-management/store-order-management-tests/fixtures/manager-store-order-management-mock-scenarios';
import {
  buildSeededOrderHeader,
  buildSeededOrderItem,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-order-management/store-order-management-tests/harness/store-order-management.seed';

describe('ManagerStoreOrderManagement Contracts', () => {
  it('exposes all 8 canonical mock scenarios', () => {
    expect(Object.keys(STORE_ORDER_MOCK_SCENARIOS).sort()).toEqual([
      'ACTIVE',
      'EMPTY',
      'FORBIDDEN',
      'NOT_FOUND',
      'SERVER_500',
      'TIMEOUT',
      'UNAUTHORIZED',
      'VALIDATION_ERROR',
    ]);
  });

  it('validates civil dates, date-range bounds, ILIKE escaping, and allowlists sort direction', () => {
    expect(isValidOrderCivilDate('2026-02-31')).toBe(false);
    expect(isValidOrderCivilDate('2024-02-29')).toBe(true);
    expect(() => assertValidOrderDateRange('2026-02-31', '2026-03-01')).toThrow(
      StoreOrderInvalidDateRangeException,
    );
    expect(() => assertValidOrderDateRange('2026-12-01', '2026-12-31')).not.toThrow();
    expect(() => assertValidOrderDateRange('2026-12-15', '2026-12-01')).toThrow(
      StoreOrderInvalidDateRangeException,
    );
    expect(escapeOrderLikePattern('100%_off\\x')).toBe('100\\%\\_off\\\\x');
    expect(resolveOrderSortSql('ASC')).toBe('ASC');
    expect(resolveOrderSortSql('DESC')).toBe('DESC');
  });

  it('guards invalid timestamps in mapper without throwing RangeError', () => {
    const wire = toStoreOrderWire(
      toStoreOrderDomain(buildSeededOrderHeader({ created_at: 'not-a-date' }), []),
    );
    expect(wire.createdAt).toBe('1970-01-01T00:00:00.000Z');
  });

  it('projects minor-unit rows to FE wire contract and renders RAG markdown', () => {
    const wire = toStoreOrderWire(
      toStoreOrderDomain(buildSeededOrderHeader(), [buildSeededOrderItem()]),
    );
    expect(wire.total).toBe(450000);
    expect(wire.items[0]?.price).toBe(450000);
    expect(mapStoreOrdersListToRag({ orders: [wire], total: 1 })).toContain('ORD-202612-0001');
    expect(mapStoreOrderDetailToRag(wire)).toContain('Whey Protein (2kg) (Tub)');
    expect(mapStoreOrdersListToRag({ orders: [], total: 0 })).toContain('No orders found.');
  });
});
