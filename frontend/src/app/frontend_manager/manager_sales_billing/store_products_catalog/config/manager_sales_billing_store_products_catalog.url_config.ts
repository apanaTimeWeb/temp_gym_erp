// RESPONSIBILITY: Owns every route path used by the Manager store module.
/**
 * @description Canonical Manager store URL/path registry. All URL literals are declared once as named constants and composed into the two canonical typed contracts below.
 * @dependencies Only module routing/API contract consumers; no business logic.
 * @edge-case Dynamic resource paths preserve the supplied identifier/query string exactly.
 */
const MANAGER_STORE_PRODUCTS_PAGES_PRODUCTS_URL = '/frontend_manager/manager_sales_billing/store_products_catalog';
const MANAGER_STORE_PRODUCTS_BACKEND_API_BASE_URL = '/api/v1/manager/store';
const MANAGER_STORE_PRODUCTS_BACKEND_API_PRODUCTS_BASE_URL = '/api/v1/manager/store/products';
const MANAGER_STORE_PRODUCTS_BACKEND_API_PRODUCT_UPDATE_URL = (id: string) => `/api/v1/manager/store/products/${encodeURIComponent(id)}`;
const MANAGER_STORE_PRODUCTS_BACKEND_API_PRODUCT_DELETE_URL = (id: string) => `/api/v1/manager/store/products/${encodeURIComponent(id)}`;
const MANAGER_STORE_PRODUCTS_BACKEND_API_SUMMARY_URL = '/api/v1/manager/store/summary';

export const MANAGER_STORE_PRODUCTS_ROUTES = {
  PAGES: {
    PRODUCTS: MANAGER_STORE_PRODUCTS_PAGES_PRODUCTS_URL,
  },
  PATHS: { ROOT_COMPATIBILITY: '/frontend_manager/manager_sales_billing' as const, LEAF: '/frontend_manager/manager_sales_billing/store_products_catalog' as const }
} as const;

export const MANAGER_STORE_PRODUCTS_API = {
  BASE: MANAGER_STORE_PRODUCTS_BACKEND_API_BASE_URL,
  PRODUCTS_BASE: MANAGER_STORE_PRODUCTS_BACKEND_API_PRODUCTS_BASE_URL,
  PRODUCT_UPDATE: MANAGER_STORE_PRODUCTS_BACKEND_API_PRODUCT_UPDATE_URL,
  PRODUCT_DELETE: MANAGER_STORE_PRODUCTS_BACKEND_API_PRODUCT_DELETE_URL,
  SUMMARY: MANAGER_STORE_PRODUCTS_BACKEND_API_SUMMARY_URL,
} as const;
