// RESPONSIBILITY: Response and UI state types for Store Sales only.
import type { QueryStatus } from '@tanstack/react-query';
import { DATE_FILTERS } from '@/app/frontend_admin/admin_sales/sales_store_sales/constants/AdminSalesStoreSalesConstants';
export type DateFilter = (typeof DATE_FILTERS)[number];
export interface StoreProduct { id:string; sku?:string; name:string; category:string; categoryAvailable?:boolean; price:number; priceMinor?:string; currencyCode?:string; stock:number; description?:string; imageUrl?:string; isActive:boolean; }
export interface StoreOrderItem { id:string; qty:number; price:number; priceMinor?:string; lineTotalMinor?:string; product:{ name:string }; }
export interface StoreOrder { id:string; orderNumber?:string; total:number; totalMinor?:string; currencyCode?:string; method:string; methodAvailable?:boolean; status:string; branchId?:string; notes?:string; createdAt:string; items?:StoreOrderItem[]; customerId?:string; customerPhone?:string; gstAmount?:number; returnStatus?:string; }
export interface StoreSummary { currencyCode?:string; totalProducts:number; totalOrders:number; totalRevenue:number; totalRevenueMinor?:string; lowStockProducts:StoreProduct[]; }
export interface AdminSalesStoreSalesState { isCustomRangeBlocked:boolean; startDate:string; endDate:string; search:string; setSearch:(value:string)=>void; currentPage:number; setCurrentPage:(page:number)=>void; storeOrders:StoreOrder[]; storeOrdersTotal:number; storeStatus:QueryStatus; storeError:string; retryStoreOrders:()=>Promise<unknown>; storeSummary:StoreSummary|null; storeSummaryStatus:QueryStatus; storeSummaryError:string; retryStoreSummary:()=>Promise<unknown>; }
