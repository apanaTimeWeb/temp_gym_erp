# Theme Contract — `system_ops_cache_management`

## Ownership and precedence
- Global semantic colors, surfaces, typography, radius, shadows, spacing, breakpoints, focus-ring visuals, motion visuals, and zero-business UI primitives are owned by `WEB_FRONTEND_UI_UX_DESIGN.md` and the host canonical `globals.css` -> Tailwind `@theme inline` mapping.
- This leaf owns its business labels, statuses, data, icon choices, behavior, and status-to-semantic-token mapping; it must not promote business-aware UI into global primitives.
- Security/privacy and verified API contracts precede visual preference; WCAG 2.2 AA and keyboard/screen-reader safety are mandatory.

## Exact semantic token utilities detected in leaf UI source
- `bg-card` -> `--bg-card` (source-derived from leaf JSX; value mapping must remain in the global theme stylesheet).
- `bg-danger-bg` -> `--danger-bg` (source-derived from leaf JSX; value mapping must remain in the global theme stylesheet).
- `bg-floating` -> `--bg-floating` (source-derived from leaf JSX; value mapping must remain in the global theme stylesheet).
- `bg-input` -> `--bg-input` (source-derived from leaf JSX; value mapping must remain in the global theme stylesheet).
- `bg-overlay` -> `--bg-overlay` (source-derived from leaf JSX; value mapping must remain in the global theme stylesheet).
- `bg-overlay-backdrop` -> `--overlay-backdrop` (source-derived from leaf JSX; value mapping must remain in the global theme stylesheet).
- `bg-page` -> `--bg-page` (source-derived from leaf JSX; value mapping must remain in the global theme stylesheet).
- `bg-primary` -> `--primary` (source-derived from leaf JSX; value mapping must remain in the global theme stylesheet).
- `bg-primary-hover` -> `--primary-hover` (source-derived from leaf JSX; value mapping must remain in the global theme stylesheet).
- `bg-primary-subtle` -> `--primary-subtle` (source-derived from leaf JSX; value mapping must remain in the global theme stylesheet).
- `bg-sidebar` -> `--bg-sidebar` (source-derived from leaf JSX; value mapping must remain in the global theme stylesheet).
- `bg-skeleton-base` -> `--skeleton-base` (source-derived from leaf JSX; value mapping must remain in the global theme stylesheet).
- `bg-success-bg` -> `--success-bg` (source-derived from leaf JSX; value mapping must remain in the global theme stylesheet).
- `bg-surface-hover` -> `--surface-hover` (source-derived from leaf JSX; value mapping must remain in the global theme stylesheet).
- `bg-warning-bg` -> `--warning-bg` (source-derived from leaf JSX; value mapping must remain in the global theme stylesheet).
- `border-border` -> `--border` (source-derived from leaf JSX; value mapping must remain in the global theme stylesheet).
- `border-border-focus` -> `--border-focus` (source-derived from leaf JSX; value mapping must remain in the global theme stylesheet).
- `border-border-input` -> `--border-input` (source-derived from leaf JSX; value mapping must remain in the global theme stylesheet).
- `border-danger` -> `--danger` (source-derived from leaf JSX; value mapping must remain in the global theme stylesheet).
- `border-warning` -> `--warning` (source-derived from leaf JSX; value mapping must remain in the global theme stylesheet).
- `ring-focus-ring` -> `--focus-ring` (source-derived from leaf JSX; value mapping must remain in the global theme stylesheet).
- `shadow-card` -> `--shadow-card` (source-derived from leaf JSX; value mapping must remain in the global theme stylesheet).
- `shadow-dialog` -> `--shadow-dialog` (source-derived from leaf JSX; value mapping must remain in the global theme stylesheet).
- `text-danger-text` -> `--danger-text` (source-derived from leaf JSX; value mapping must remain in the global theme stylesheet).
- `text-on-primary` -> `--text-on-primary` (source-derived from leaf JSX; value mapping must remain in the global theme stylesheet).
- `text-primary-text` -> `--primary-text` (source-derived from leaf JSX; value mapping must remain in the global theme stylesheet).
- `text-success-text` -> `--success-text` (source-derived from leaf JSX; value mapping must remain in the global theme stylesheet).
- `text-text-muted` -> `--text-muted` (source-derived from leaf JSX; value mapping must remain in the global theme stylesheet).
- `text-text-primary` -> `--text-primary` (source-derived from leaf JSX; value mapping must remain in the global theme stylesheet).
- `text-text-secondary` -> `--text-secondary` (source-derived from leaf JSX; value mapping must remain in the global theme stylesheet).
- `text-warning-text` -> `--warning-text` (source-derived from leaf JSX; value mapping must remain in the global theme stylesheet).

## Responsive contract
- Observed responsive breakpoints: `md`, `sm`.
- Cards and button bars reflow vertically on narrow viewports (`flex-col sm:flex-row`, `grid-cols-1 md:grid-cols-3`) without horizontal overflow.

## Accessibility and interaction contract
- Meet WCAG 2.2 AA for contrast, keyboard operation, focus visibility, screen-reader naming, error identification, and responsive reflow.
- Interactive targets meet `44px` minimum (`min-h-11` / `min-w-11`); modals expose `role="dialog"`, `aria-modal="true"`, focus trap/restoration, `Escape` closing, and unsaved-selection confirmation.
- Respect `prefers-reduced-motion` through `motion-safe:` utilities.

## Forbidden visual patterns
- No inline `style={{...}}`, raw hex/RGB colors, arbitrary CSS-variable utilities (`h-[2px]`), or gradients in authenticated dashboard controls/cards.
- Never use semantic background opacity modifiers (`bg-success/10`, `bg-primary/20`); use explicit `*-bg` or `*-subtle` tokens.
