# Manager Hr — Hr Staff Management Theme Contract

## Leaf styling boundary
The Tier3 root renders no independent business UI. Styling ownership belongs to `manager_hr/staff_directory/`.

## Semantic design rules
- Use approved semantic design tokens rather than raw hex/RGB/HSL or arbitrary palette values.
- Keep visible keyboard focus and accessible labels; honor reduced-motion preferences.
- Preserve responsive behavior at 320, 375, 425, 768, 1024, 1440 and 1920 CSS-pixel widths.
- Do not introduce inline styles or rely on unverified global host token behavior.

# Manager Hr Module Theme Contract

This contract belongs only to `src/app/frontend_manager/manager_hr`. It records the exact global semantic theme variables consumed by the current implementation. The global design system remains the visual source of truth.

## Consumed Global Semantic Tokens

| CSS Variable | Current Usage |
| --- | --- |
| `--bg-card` | card/panel surface |
| `--bg-input` | input surface |
| `--bg-overlay` | dialog/drawer surface |
| `--bg-page` | page surface |
| `--border` | standard borders/dividers |
| `--danger` | solid danger surface |
| `--danger-bg` | subtle danger surface |
| `--danger-text` | danger text |
| `--focus-ring` | keyboard focus ring |
| `--info` | solid info surface |
| `--primary` | primary brand/active controls |
| `--primary-hover` | primary hover state |
| `--primary-subtle` | subtle primary surfaces |
| `--shadow-card` | card elevation |
| `--shadow-dialog` | dialog elevation |
| `--skeleton-base` | skeleton base |
| `--skeleton-highlight` | skeleton highlight |
| `--success` | solid success surface |
| `--success-bg` | subtle success surface |
| `--success-text` | success text |
| `--surface-highlight` | table/header highlight surface |
| `--surface-hover` | interactive hover surface |
| `--text-on-danger` | text on solid danger |
| `--text-on-info` | text on solid info |
| `--text-on-primary` | text on solid primary |
| `--text-on-success` | text on solid success |
| `--text-primary` | primary text |
| `--text-secondary` | secondary text/labels |
| `--warning` | solid warning surface |
| `--warning-bg` | subtle warning surface |
| `--warning-text` | warning text |

## Binding Rules

- No raw hex colors, arbitrary Tailwind color values, or raw RGBA colors may be introduced into module JSX.
- Semantic background opacity modifiers such as `bg-success/10` and `bg-primary/20` are forbidden.
- Solid semantic backgrounds require the appropriate documented on-color; otherwise use the subtle `*-bg` variant.
- Feature-specific business status mappings remain local to this feature.
- No feature-local CSS variable is defined by this module unless explicitly documented here.

## Portability

When this feature is copied to another compatible application, define the listed semantic variables through that application's canonical global theme stylesheet and preserve the same semantic meanings.

## Additional Consumed Global Tokens (Deep Audit)

| CSS Variable | Current Usage |
| --- | --- |
| `--font-size-badge` | badge typography |
| `--overlay-backdrop` | modal/drawer backdrop |
| `--text-on-warning` | text on solid warning |
| `--border-input` | accessible input border contrast |

## Audit Fixes Verified (Unit 27)
- Replaced undefined `bg-surface` class in `ManagerStaffDirectoryStaffProfileModal.tsx` with `bg-input`.
- Aligned sticky headers/columns in `StaffTable.tsx`, `StaffTableContent.tsx`, and `StaffModal.tsx` from `z-20`/`z-30` to `z-10`.
- Added `role="region"`, `tabIndex={0}`, and translated `STAFF_DIR_ARIA_STAFF_TABLE` on the staff table scroll container.
- Replaced numeric skeleton index keys in `StaffTable.tsx` with stable string keys.
- Added `ManagerStaffDirectorySectionBoundary` wrapping the staff directory table.

## Additional Consumed Motion Tokens (Static Source Audit)

| CSS Variable | Current Usage |
| --- | --- |
