// RESPONSIBILITY: Mock records for Store Sales orders and summary only.
import { ADMIN_SALES_ORDER_STATUS } from '@/app/frontend_admin/admin_sales/sales_store_sales/constants/AdminSalesStoreSalesConstants';
import type { StoreProduct, StoreOrder } from '@/app/frontend_admin/admin_sales/sales_store_sales/types/AdminSalesStoreSalesTypes';
export const MOCK_ADMIN_STORE_PRODUCTS: StoreProduct[] = [
  { id: '70bab929-54e1-4ad1-b47f-9dd46044a87e', name: 'Protein Shaker', category: 'Accessories', price: 499, stock: 22, isActive: true },
  { id: 'bcbf00e6-b910-44c1-af75-cf7f0892ea4d', name: 'Gym Towel', category: 'Accessories', price: 299, stock: 45, isActive: true },
  { id: '63c0287e-90bc-460b-aaaa-07c64a126e1d', name: 'Whey Protein 1kg', category: 'Supplements', price: 2499, stock: 8, isActive: true },
  { id: '41313f22-fe92-40cb-b84f-c43a507030e8', name: 'Resistance Band', category: 'Equipment', price: 799, stock: 16, isActive: true },
];

export const MOCK_ADMIN_STORE_ORDERS: StoreOrder[] = [
  { id: '602ff7d5-89f3-42cb-8354-6e70dac0f076', orderNumber: 'ORD-1001', branchId: '11111111-1111-4111-8111-111111111101', total: 2798, method: 'UPI', status: ADMIN_SALES_ORDER_STATUS.PAID, createdAt: '2026-09-18T10:30:00Z', items: [
    { id: '861ba602-d537-4712-8dd6-26205b042b12', qty: 1, price: 2499, product: { name: 'Whey Protein 1kg' } },
    { id: 'a10a2f89-c1b7-48a7-8f58-9eb718f85b5a', qty: 1, price: 299, product: { name: 'Gym Towel' } },
  ] },
  { id: '8e7c2a5d-8cfb-422e-a559-da9ed7921687', orderNumber: 'ORD-1002', branchId: '11111111-1111-4111-8111-111111111102', total: 1298, method: 'Card', status: ADMIN_SALES_ORDER_STATUS.PAID, createdAt: '2026-09-17T14:15:00Z', items: [
    { id: 'c6695fc2-957c-4289-bd98-43e1d7c2f4ef', qty: 1, price: 499, product: { name: 'Protein Shaker' } },
    { id: '7fbff369-2bb9-44ed-af1c-add21629c126', qty: 1, price: 799, product: { name: 'Resistance Band' } },
  ] },
  { id: 'a780c076-f930-45fd-b9c6-e6449b3bb0c7', orderNumber: 'ORD-1003', branchId: '11111111-1111-4111-8111-111111111103', total: 998, method: 'Cash', status: ADMIN_SALES_ORDER_STATUS.PAID, createdAt: '2026-09-16T18:00:00Z', items: [
    { id: '9681e6c6-ea14-4e3e-a2cc-85c2a03d57d8', qty: 2, price: 499, product: { name: 'Protein Shaker' } },
  ] },
  { id: '237b5ac0-be3a-44e9-851d-beaaa79f45d6', orderNumber: 'ORD-1004', branchId: '11111111-1111-4111-8111-111111111101', total: 299, method: 'UPI', status: ADMIN_SALES_ORDER_STATUS.PAID, createdAt: '2026-09-15T08:40:00Z', items: [
    { id: '0db07778-81f3-41d2-92f6-fc05ba4c9ecf', qty: 1, price: 299, product: { name: 'Gym Towel' } },
  ] },
  { id: '0271d4e8-81f3-4717-8fcc-84b865b7c8e3', orderNumber: 'ORD-1005', branchId: '11111111-1111-4111-8111-111111111102', total: 1598, method: 'Card', status: ADMIN_SALES_ORDER_STATUS.PAID, createdAt: '2026-09-13T12:20:00Z', items: [
    { id: 'a3408374-6f65-42e5-ad82-f22543aa7654', qty: 2, price: 799, product: { name: 'Resistance Band' } },
  ] },
  { id: 'fad463ca-d3f4-436b-ae4c-78ac67a1077a', orderNumber: 'ORD-1006', branchId: '11111111-1111-4111-8111-111111111104', total: 4998, method: 'UPI', status: ADMIN_SALES_ORDER_STATUS.PAID, createdAt: '2026-09-10T16:45:00Z', items: [
    { id: 'aa016242-5e73-4a40-93df-6f3256652e5f', qty: 2, price: 2499, product: { name: 'Whey Protein 1kg' } },
  ] },
];
