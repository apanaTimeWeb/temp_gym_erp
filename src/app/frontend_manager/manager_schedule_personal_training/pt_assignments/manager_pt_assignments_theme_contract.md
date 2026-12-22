# Manager Pt — Pt Assignments Theme Contract

## Leaf styling boundary
The Tier3 root renders no independent business UI. Styling ownership belongs to `manager_pt/pt_assignments/`.

## Semantic design rules
- Use approved semantic design tokens rather than raw hex/RGB/HSL or arbitrary palette values.
- Keep visible keyboard focus and accessible labels; honor reduced-motion preferences.
- Preserve responsive behavior at 320, 375, 425, 768, 1024, 1440 and 1920 CSS-pixel widths.
- Do not introduce inline styles or rely on unverified global host token behavior.

# Manager Pt Module Theme Contract

This contract belongs only to `src/app/frontend_manager/manager_pt`. It records the exact global semantic theme variables consumed by the current implementation. The global design system remains the visual source of truth.

## Consumed Global Semantic Tokens

| CSS Variable | Current Usage |
| --- | --- |
| `--bg-card` | card/panel surface |
| `--bg-header` | header surface |
| `--bg-input` | input surface |
| `--bg-overlay` | dialog/drawer surface |
| `--bg-page` | page surface |
| `--border` | standard borders/dividers |
| `--danger` | solid danger surface |
| `--danger-bg` | subtle danger surface |
| `--danger-text` | danger text |
| `--focus-ring` | keyboard focus ring |
| `--info-bg` | subtle info surface |
| `--info-text` | info text |
| `--primary` | primary brand/active controls |
| `--primary-hover` | primary hover state |
| `--primary-subtle` | subtle primary surfaces |
| `--shadow-card` | card elevation |
| `--shadow-dialog` | dialog elevation |
| `--skeleton-base` | skeleton base |
| `--skeleton-highlight` | skeleton highlight |
| `--success-bg` | subtle success surface |
| `--success-text` | success text |
| `--text-on-danger` | text on solid danger |
| `--text-on-primary` | text on solid primary |
| `--text-primary` | primary text |
| `--text-secondary` | secondary text/labels |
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
| `--overlay-backdrop` | modal/drawer backdrop |
## Additional Consumed Tokens (Static Source Audit)

| CSS Variable | Current Usage |
| --- | --- |
| `--warning` | Solid warning border/outline color |
| `--success` | Solid success button surface (`bg-success text-on-success`, `hover:opacity-90`) |
| `--text-on-success` | Text on solid success button |
| `--surface-highlight` | Sticky table header surface (`z-10`) |
| `--surface-hover` | Row and sticky-column hover surface |
| `--border-input` | Accessible input border contrast |

## Audit Fixes Verified (Unit 24)
- Removed undefined tokens `text-text-muted` (replaced with `text-text-secondary`) and `hover:bg-success-hover` (replaced with `hover:opacity-90`).
- Removed duplicate skeleton background class (`bg-skeleton-base bg-skeleton-highlight`) in `loading.tsx`.
- Aligned sticky table headers/columns from `z-20`/`z-30` to `z-10` so they stay below app header (`z-20`) and modals (`z-30`).
- Added `role="region"`, `tabIndex={0}`, and translated `aria-label` on table scroll containers.

## Additional Consumed Motion Tokens (Static Source Audit)

| CSS Variable | Current Usage |
| --- | --- |
