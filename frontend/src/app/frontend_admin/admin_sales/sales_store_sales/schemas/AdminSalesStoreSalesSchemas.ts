// RESPONSIBILITY: Runtime schemas for Store Sales order and summary responses only.
import { z } from 'zod';
export const storeProductSchema = z.object({
  id: z.string(),
  sku: z.string().optional(),
  name: z.string(),
  category: z.string(),
  categoryAvailable: z.boolean().optional(),
  price: z.number().int().nonnegative(),
  priceMinor: z.string().optional(),
  currencyCode: z.string().length(3).optional(),
  stock: z.number().int().nonnegative(),
  description: z.string().optional(),
  imageUrl: z.string().optional(),
  isActive: z.boolean(),
});
export const storeOrderItemSchema = z.object({
  id: z.string(),
  qty: z.number().int().nonnegative(),
  price: z.number().int().nonnegative(),
  priceMinor: z.string().optional(),
  lineTotalMinor: z.string().optional(),
  product: z.object({ name: z.string() }),
});
export const storeOrderSchema = z.object({
  id: z.string(),
  orderNumber: z.string().optional(),
  total: z.number().int().nonnegative(),
  totalMinor: z.string().optional(),
  currencyCode: z.string().length(3).optional(),
  method: z.string(),
  methodAvailable: z.boolean().optional(),
  status: z.string(),
  branchId: z.string().optional(),
  customerId: z.string().optional(),
  customerPhone: z.string().optional(),
  notes: z.string().optional(),
  createdAt: z.string(),
  items: z.array(storeOrderItemSchema).optional(),
});
export const storeSummarySchema = z.object({
  currencyCode: z.string().length(3).optional(),
  totalProducts: z.number().int().nonnegative(),
  totalOrders: z.number().int().nonnegative(),
  totalRevenue: z.number().int().nonnegative(),
  totalRevenueMinor: z.string().optional(),
  lowStockProducts: z.array(storeProductSchema),
});
export const storeOrdersPaginationMetaSchema = z.object({
  page: z.number().int().positive(),
  limit: z.number().int().positive(),
  total: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative(),
});
export const storeOrdersResponseSchema = z.object({
  orders: z.array(storeOrderSchema),
  total: z.number().int().nonnegative(),
  meta: storeOrdersPaginationMetaSchema.optional(),
});
export const storeOrdersSummaryResponseSchema = z.object({ summary: storeSummarySchema });
