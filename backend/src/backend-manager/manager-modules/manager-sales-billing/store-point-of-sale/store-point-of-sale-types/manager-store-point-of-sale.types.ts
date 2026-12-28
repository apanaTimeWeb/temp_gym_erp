// RESPONSIBILITY: Internal domain, locked-product row, persistence, and FE-matching wire types for store-point-of-sale.
// FLOW: WriteRepository -> Orchestrator -> Mapper -> ApiSuccess<StorePosOrderWire>.

import type { StorePosPaymentMethod } from '@/backend-manager/manager-modules/manager-sales-billing/store-point-of-sale/store-point-of-sale-constants/manager-store-point-of-sale.constants';

/** Deduplicated cart line item (positive integer qty). */
export interface StorePosMergedItem {
  productId: string;
  qty: number;
}

/** Locked TENANT_DB.store_products row fetched FOR UPDATE during POS checkout. */
export interface StorePosLockedProductRow {
  id: string;
  name: string;
  unit: string | null;
  price_minor: number | string;
  currency: string;
  stock_qty: number | string;
  is_active: boolean;
}

/** Priced order line calculated authoritatively from locked DB product rows. */
export interface StorePosPricedLine {
  productId: string;
  productName: string;
  productUnit: string | null;
  qty: number;
  unitPriceMinor: number;
  lineTotalMinor: number;
}

/** Persisted order line record returned after INSERT. */
export interface StorePosInsertedLine {
  id: string;
  productId: string;
  productName: string;
  productUnit: string | null;
  qty: number;
  unitPriceMinor: number;
}

/** Persisted order header returned after INSERT. */
export interface StorePosInsertedOrder {
  id: string;
  orderNumber: string;
  totalMinor: number;
  gstAmountMinor: number;
  currency: string;
  method: StorePosPaymentMethod;
  status: string;
  returnStatus: string;
  notes: string | null;
  memberId: string | null;
  createdAt: Date;
}

/** Wire DTO matching FE `orderSchema` (+ orderNumber & currency) 1:1. */
export interface StorePosOrderWire {
  id: string;
  orderNumber: string;
  total: number;
  currency: string;
  method: string;
  status: string;
  returnStatus: string;
  createdAt: string;
  gstAmount: number;
  notes?: string;
  customerId?: string;
  items: Array<{
    id: string;
    qty: number;
    price: number;
    product: { name: string; unit?: string };
  }>;
}

/** Outbox + redacted audit record input written inside the checkout transaction. */
export interface StorePosEventAuditInput {
  gymId: string;
  branchId: string;
  orderId: string;
  orderNumber: string;
  actorId: string;
  actorRole: string;
  correlationId: string;
  totalMinor: number;
  currency: string;
  method: StorePosPaymentMethod;
  itemCount: number;
}
