# Manager Support Tickets — Forbidden Rules

1. Do NOT import business components, hooks, schemas, API clients, stores, or fixtures from sibling modules.
2. Do NOT hardcode API URLs outside `config/manager_support_tickets.url_config.ts`.
3. Do NOT use `window.alert()`, `window.confirm()`, or `react-hot-toast`. Emit deduplicated toasts strictly via `utils/ManagerSupportTicketsErrorToast.ts` (`sonner` with deterministic `{ id }`).
4. Do NOT mutate query cache directly or invalidate unscoped `all` — invalidate `scopedAll(scope)` via TanStack Query.
5. Do NOT use dead `getUser()` — read session scope via `usePermissions()`.
6. Do NOT place fake/demo fallbacks inside components or production hooks; MSW fixtures belong strictly in `mocks/`.
7. Do NOT use raw hex/RGB/Tailwind palette colors, `bg-gradient-*`, or sticky table headers above `z-10`.
8. Do NOT leak raw `error.message` or stack traces to UI/toasts; map via `ManagerSupportTicketsDomainError`.
