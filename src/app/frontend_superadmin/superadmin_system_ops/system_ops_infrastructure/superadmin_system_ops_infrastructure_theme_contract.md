# Theme Contract — `system_ops_infrastructure`

## Ownership and precedence
- Global semantic colors, surfaces, typography, radius, shadows, spacing, breakpoints, focus-ring visuals, motion visuals, and zero-business UI primitives are owned by `WEB_FRONTEND_UI_UX_DESIGN.md` and the host canonical `globals.css` -> Tailwind `@theme inline` mapping.
- This leaf owns its business labels, statuses, data, icon choices, and status-to-semantic-token mapping; it defines no local hex palettes.

## Exact semantic token utilities detected in leaf UI source
- Surfaces: `bg-page`, `bg-card`, `bg-floating`, `bg-input`, `bg-overlay`, `bg-overlay-backdrop`, `bg-skeleton-base`, `bg-surface-hover`, `bg-primary`, `bg-primary-hover`, `bg-info-bg`, `bg-warning-bg`, `bg-success-bg`, `bg-danger-bg`.
- Borders & elevation: `border-border`, `border-info`, `border-warning`, `border-success`, `ring-focus-ring`, `shadow-card`, `shadow-dialog`.
- Text: `text-text-primary`, `text-text-secondary`, `text-on-primary`, `text-info-text`, `text-warning-text`, `text-success-text`, `text-danger-text`.

## Responsive & accessibility contract
- Responsive breakpoints: `sm`, `md`, `lg`; grid cards and controls reflow cleanly without horizontal overflow.
- Interactive targets meet `min-h-11` (`44px`); dialogs expose `role="dialog"`, `aria-modal="true"`, focus containment, and `Escape` restoration; animations use `motion-safe:`.
