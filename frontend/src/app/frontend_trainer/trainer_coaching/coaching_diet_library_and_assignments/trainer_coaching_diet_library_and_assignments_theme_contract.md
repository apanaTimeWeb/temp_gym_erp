# Diet Library and Assignments — Theme Contract

Semantic Tailwind v4 via `globals.css` + `@theme inline`; dark default and accessible light override.

- Surfaces: `bg-page`, `bg-card`, `bg-overlay`, `bg-overlay-backdrop`, `bg-input`, `bg-popover`.
- Text: `text-text-primary`, `text-text-secondary`, `text-primary-text`, `text-on-primary`, `text-on-danger`, `text-on-info`.
- Focus: `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring`; controls `min-h-11`, `min-w-11` where appropriate.
- Borders/spacing: `border-border`, `border-border-input`, `border-border-focus`, `rounded-lg`, `rounded-xl`, `rounded-2xl`, responsive `sm:`/`md:`/`lg:` layouts.
- Feedback: `bg-success-bg` + `text-success-text`, `bg-danger-bg` + `text-danger-text`, `bg-warning-bg` + `text-warning-text`, `bg-info-bg` + `text-info-text`, `bg-primary-subtle` + `text-primary-text`.
- Loading: `bg-skeleton-base`, `bg-skeleton-highlight`, `motion-safe:animate-pulse`, spinner `motion-safe:animate-spin motion-reduce:hidden`.
- Layering: `z-10` sticky bars, `z-30` modals/dialogs (`DietModal`, `AssignModal`, `DietFormModal`, `DeleteRequestModal`, `ConfirmModal`), `z-40` popovers/tooltips/dropdowns (`SearchableDropdown`, `Tooltip`). Zero arbitrary `z-[*]` values.
- Responsiveness: logical properties (`ps-*`, `pe-*`, `start-*`, `end-*`), no horizontal overflow at 320px, 2× font resize.
- Retain original EN/HI labels; test keyboard focus trap and escape/unsaved-changes confirmation.

No inline theme colors, hardcoded HEX in JSX, `hover:opacity-*`, or opacity modifiers on semantic backgrounds. Verified browser contrast, 7-width rendering, and RTL remain `DEFERRED_TO_HOST_RUNTIME`.

## Verified Consumed-Token Inventory

| Consumed Tailwind utility | `globals.css` mapping |
|---|---|
| `bg-card` | `--bg-card` |
| `bg-danger-bg` | `--danger-bg` |
| `bg-info-bg` | `--info-bg` |
| `bg-input` | `--bg-input` |
| `bg-overlay` | `--bg-overlay` |
| `bg-overlay-backdrop` | `--overlay-backdrop` |
| `bg-page` | `--bg-page` |
| `bg-popover` | `--bg-popover` |
| `bg-primary` | `--primary` |
| `bg-primary-hover` | `--primary-hover` |
| `bg-primary-subtle` | `--primary-subtle` |
| `bg-skeleton-base` | `--skeleton-base` |
| `bg-skeleton-highlight` | `--skeleton-highlight` |
| `bg-success-bg` | `--success-bg` |
| `bg-warning-bg` | `--warning-bg` |
| `border-border` | `--border` |
| `border-border-focus` | `--border-focus` |
| `border-border-input` | `--border-input` |
| `border-danger` | `--danger` |
| `border-warning` | `--warning` |
| `ring-focus-ring` | `--focus-ring` |
| `shadow-card` | `--shadow-card` |
| `shadow-dialog` | `--shadow-dialog` |
| `shadow-popover` | `--shadow-popover` |
| `text-danger-text` | `--danger-text` |
| `text-info-text` | `--info-text` |
| `text-on-danger` | `--text-on-danger` |
| `text-on-info` | `--text-on-info` |
| `text-on-primary` | `--text-on-primary` |
| `text-page-title` | `--font-size-page-title` |
| `text-primary-text` | `--primary-text` |
| `text-section-title` | `--font-size-section-title` |
| `text-success-text` | `--success-text` |
| `text-text-primary` | `--text-primary` |
| `text-text-secondary` | `--text-secondary` |
| `text-warning-text` | `--warning-text` |
