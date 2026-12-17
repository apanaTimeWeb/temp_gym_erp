# Theme Contract — `system_ops_jobs`

## Ownership and precedence
- Global semantic colors, surfaces, typography, radius, shadows, spacing, breakpoints, focus-ring visuals, motion visuals, and zero-business UI primitives are owned by `WEB_FRONTEND_UI_UX_DESIGN.md` and the host canonical `globals.css` -> Tailwind `@theme inline` mapping.
- This leaf owns its business labels, statuses, data, icon choices, and status-to-semantic-token mapping without introducing raw colors or local theme palettes.

## Exact semantic token utilities detected in leaf UI source
- Surfaces: `bg-page`, `bg-card`, `bg-header`, `bg-floating`, `bg-input`, `bg-overlay`, `bg-overlay-backdrop`, `bg-sidebar`, `bg-skeleton-base`, `bg-surface-hover`, `bg-surface-highlight`, `bg-primary`, `bg-primary-hover`, `bg-primary-subtle`, `bg-success-bg`, `bg-warning-bg`, `bg-danger-bg`.
- Borders & elevation: `border-border`, `border-border-focus`, `border-danger`, `ring-focus-ring`, `shadow-card`, `shadow-dialog`.
- Text: `text-text-primary`, `text-text-secondary`, `text-on-primary`, `text-primary-text`, `text-success-text`, `text-warning-text`, `text-danger-text`.

## Responsive & accessibility contract
- Observed responsive breakpoints: `lg`, `md`, `sm`; data table reflows into mobile card stack below `md` with `data-mobile-label` attributes.
- Interactive targets meet `min-h-11` / `min-w-11` (`44px`); inspect dialog exposes `role="dialog"`, `aria-modal="true"`, focus containment, and `Escape` restoration.
