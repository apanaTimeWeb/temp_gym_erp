# Theme & UI Contract: superadmin_affiliates_management

Preserves the application's Electric Orange (`#FF5A1F`) primary action accent and Deep Obsidian dark surface palette strictly via semantic tokens from `src/app/globals.css`.

## Canonical Tokens Used
- **Surfaces & Cards:** `bg-card`, `bg-floating`, `bg-surface-hover`, `border-border`, `shadow-card`
- **Modals & Overlays:** `z-30`, `bg-overlay-backdrop`, `bg-overlay`, `shadow-dialog`
- **Typography:** `text-page-title` (H1), `text-section-title` (H2/Dialog), `text-kpi` (Stats), `text-text-primary`, `text-text-secondary`, `text-primary-text`
- **Inputs & Controls:** `bg-input`, `border-border-input`, `focus:border-border-focus`, `border-danger-text`, `focus-visible:ring-focus-ring`, `ring-offset-page`
- **Semantic Status & Actions:** `bg-primary hover:bg-primary-hover text-on-primary`, `bg-danger-bg text-danger-text border-danger-text`, `bg-success-bg text-success-text`, `bg-info-bg text-info-text`, `text-warning-text`
- **Loading Skeletons:** `bg-skeleton-base motion-safe:animate-pulse`

## Touch Targets, Icons & Motion
- **Touch Targets:** Buttons, inputs, selects, pagination size selector, clear-search trigger, and row icon actions enforce `min-h-11` (`44px`) and `min-w-11` (`44px`).
- **Icons (`lucide-react`):** Uniform `size={18} strokeWidth={2}` with `aria-hidden="true"` inside labeled buttons/badges.
- **Motion:** All animations/transitions guarded by `motion-safe:` (`motion-safe:duration-base`, `motion-safe:animate-spin`, `motion-safe:animate-pulse`, `motion-safe:active:scale-95`).
