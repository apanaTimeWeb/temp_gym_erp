# Theme Contract — `system_ops_migrations`

## Ownership and precedence
- Global semantic colors, surfaces, typography, radius, shadows, spacing, breakpoints, focus-ring visuals, motion visuals, and zero-business UI primitives are owned by `WEB_FRONTEND_UI_UX_DESIGN.md` and the host canonical `globals.css` -> Tailwind `@theme inline` mapping.
- This leaf owns its business labels, statuses, data, icon choices, behavior, and status-to-semantic-token mapping; it must not promote business-aware UI into global primitives.
- Security/privacy and verified API contracts precede visual preference; WCAG 2.2 AA and keyboard/screen-reader safety are mandatory.

## Exact semantic token utilities detected in leaf UI source
- `bg-card` -> `--bg-card`
- `bg-danger-bg` -> `--danger-bg`
- `bg-floating` -> `--bg-floating`
- `bg-input` -> `--bg-input`
- `bg-primary` -> `--primary`
- `bg-primary-hover` -> `--primary-hover`
- `bg-primary-subtle` -> `--primary-subtle`
- `bg-skeleton-base` -> `--skeleton-base`
- `bg-success-bg` -> `--success-bg`
- `bg-surface-highlight` -> `--surface-highlight`
- `bg-surface-hover` -> `--surface-hover`
- `bg-warning-bg` -> `--warning-bg`
- `border-border` -> `--border`
- `border-border-focus` -> `--border-focus`
- `border-border-input` -> `--border-input`
- `ring-focus-ring` -> `--focus-ring`
- `shadow-card` -> `--shadow-card`
- `text-danger-text` -> `--danger-text`
- `text-on-primary` -> `--text-on-primary`
- `text-primary-text` -> `--primary-text`
- `text-success-text` -> `--success-text`
- `text-text-primary` -> `--text-primary`
- `text-text-secondary` -> `--text-secondary`
- `text-warning-text` -> `--warning-text`

## Responsive contract
- Observed responsive breakpoints: `sm`, `md`, `lg` (fluid stacking from `320px`–`1920px`, card-stack table below `md`, horizontal scroll wrapper at desktop).
- Every data cell retains `data-mobile-label` for narrow-view readability alongside `<th scope="col">` semantics.

## Accessibility and interaction contract
- WCAG 2.2 AA contrast, keyboard navigation, `focus-visible:ring-focus-ring`, interactive minimum `min-h-11` (`44px`), localized copy-version `aria-label`, and `size={18} strokeWidth={2}` Lucide icons.
- `motion-safe:` prefix applied across all transitions, spinner animations, and skeleton pulse states with semantic durations (`duration-fast`, `duration-base`).
- `<h1>` page landmarks enforced across main view, `error.tsx`, and `not-found.tsx`.

## Forbidden visual patterns
- Zero inline `style={{...}}`, raw hex/RGB colors, arbitrary pixel/font brackets (`text-[11px]`, `h-[2px]`), raw Tailwind palette scales (`slate-*`, `blue-*`), opacity modifiers (`bg-blue-500/35`), or hero gradients inside ERP views.
