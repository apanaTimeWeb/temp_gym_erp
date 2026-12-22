# Theme Contract — `layout_shell`

## Ownership and precedence
- Global semantic colors, surfaces, typography, radius, shadows, spacing, breakpoints, focus-ring visuals, motion visuals, and zero-business UI primitives are owned by `WEB_FRONTEND_UI_UX_DESIGN.md` and the host canonical `globals.css` → Tailwind `@theme inline` mapping.
- This leaf owns its business labels, statuses, data, icon choices, behavior, and status-to-semantic-token mapping; it must not promote business-aware UI into global primitives.
- Security/privacy and verified API contracts precede visual preference; WCAG 2.2 AA and keyboard/screen-reader safety are mandatory.

## Exact semantic token utilities detected in leaf UI source
- `bg-card` → `--bg-card`
- `bg-floating` → `--bg-floating`
- `bg-overlay` → `--bg-overlay`
- `bg-primary` → `--primary` (used via `var(--primary)` in `SuperadminPlatformShellLayoutTopLoader`)
- `bg-skeleton-base` → `--skeleton-base`
- `border-border` → `--border`
- `hover:bg-surface-hover` → `--surface-hover`
- `ring-focus-ring` → `--focus-ring`
- `shadow-card` → `--shadow-card`
- `shadow-dialog` → `--shadow-dialog`
- `text-page-title` → semantic page title typography utility (verified in host `globals.css`)
- `text-section-title` → semantic section title typography utility (verified in host `globals.css`)
- `text-sm` → `14px` body scale (host `globals.css` does not yet define `@utility text-body`)
- `text-text-primary` → `--text-primary`
- `text-text-secondary` → `--text-secondary`
- `motion-safe:duration-base` / `motion-safe:animate-pulse` / `motion-safe:active:scale-95` → reduced-motion-safe interaction utilities (verified in host `globals.css`)

## Z-index & palette note
- `.superadmin-header` uses `z-index: 20` (Design §12 & §30 navbar layer, below `z-30` modals, `z-40` popovers, and `z-50` toasts).
- Host uses the user-approved electric-orange palette in `globals.css` (`:root` + `.dark`); this leaf consumes semantic tokens only.
- `globals.css` gap logged: `--text-body`, `--text-badge`, `--text-table-header`, `--text-caption` `@utility`/`@theme inline` mappings are absent in host `globals.css` (host change requires separate authorization).

## Responsive contract
- Observed responsive breakpoints: `md`, `xl`.
- Preserve semantic HTML structure, content reflow, readable focus order, and non-overflowing controls at narrow viewport widths.

## Accessibility and interaction contract
- Meet WCAG 2.2 AA for contrast, keyboard operation, focus visibility, screen-reader naming, error identification, and responsive reflow.
- Interactive targets must meet the global design minimum (44px target class sizing for web UI); use explicit accessible names for icon-only controls.
- Respect `prefers-reduced-motion` through `motion-safe:` behavior; do not make animation necessary to understand or operate the interface.
- Forms must expose field errors and pending/disabled state; dialogs must have correct role, modal semantics, focus containment/restoration, Escape/close behavior, and unsaved-change protection where applicable.

## Forbidden visual patterns
- No inline `style={{...}}` for business UI, raw hex/RGB colors, arbitrary CSS-variable utilities, or duplicate local theme palettes.
- Never use semantic background opacity modifiers such as `bg-success/10` or `bg-primary/20`; use explicit `*-bg` or `*-subtle` tokens.
- When using a solid semantic background (`bg-primary`, `bg-danger`, `bg-success`, `bg-warning`, or `bg-info`), pair it with the corresponding `text-on-*` utility.
- Aggressive gradients are restricted to unauthenticated landing-page hero CTAs; do not use them in authenticated ERP pages.

## Verification boundary
- The utility list above is a static scan of authored, non-test TSX and is not proof that the host `globals.css` defines/mappings are correct.
- Host `globals.css`/Tailwind token mapping and visual browser behavior remain `NOT_VERIFIED` without the host stylesheet and runtime.

### B02 source update
The host document dark class is the single observed theme authority. Recovery controls use semantic text and focus-ring tokens, min-h-11/min-w-11 and wrapping; the skeleton width is bounded, modal scroll height includes a dvh enhancement, and the date-input border uses the global border token without raw color fallback. Nested layout-hook dialogs share scroll-lock ownership; unrelated host overlays are not certified by this hook. Prior token inventory is historical, not a complete current utility scan. Physical contrast, focus and responsive rendering remain deferred.
