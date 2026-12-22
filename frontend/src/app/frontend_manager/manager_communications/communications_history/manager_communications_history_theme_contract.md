# Manager Communications — Communications Campaigns Theme Contract

## Leaf styling boundary
The Tier3 root renders no independent business UI. Styling ownership belongs to `manager_communications/communications_history/`.

## Semantic design rules
- Use approved semantic design tokens rather than raw hex/RGB/HSL or arbitrary palette values.
- Keep visible keyboard focus and accessible labels; honor reduced-motion preferences.
- Preserve responsive behavior at 320, 375, 425, 768, 1024, 1440 and 1920 CSS-pixel widths.
- Do not introduce inline styles or rely on unverified global host token behavior.

# Manager Communications Module Theme Contract

This contract belongs only to `src/app/frontend_manager/manager_communications`. It records the exact global semantic theme variables consumed by the current implementation. The global design system remains the visual source of truth.

## Consumed Global Semantic Tokens

| CSS Variable | Current Usage |
| --- | --- |
| `--bg-card` | card/panel surface |
| `--bg-input` | input surface |
| `--bg-overlay` | dialog/drawer surface |
| `--bg-page` | page surface |
| `--border` | standard borders/dividers |
| `--border-focus` | focused border |
| `--danger` | solid danger surface |
| `--danger-bg` | subtle danger surface |
| `--danger-text` | danger text |
| `--focus-ring` | keyboard focus ring |
| `--info` | solid info surface |
| `--info-bg` | subtle info surface |
| `--info-text` | info text |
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
| `--text-disabled` | disabled text |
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
| `--font-size-kpi` | KPI typography |
| `--overlay-backdrop` | modal/drawer backdrop |
| `--text-on-warning` | text on solid warning |

## Additional Consumed Motion & Surface Tokens (Verified Source Audit)

| CSS Variable / Utility | Current Usage |
| --- | --- |
| `--surface-hover` | row hover highlight |
| `--surface-highlight` | sticky table header background |
| `--duration-fast` / `--duration-base` | `motion-safe:duration-*` transitions |
| `motion-safe:animate-pulse` | route and KPI loading skeletons |

## Z-Index Layering & Gradient Removal (Verified)
- `z-10`: sticky table header row and primary cell accent bar
- `z-20`: sticky corner header cell inside overflow container
- Replaced decorative gradients in `Main.tsx` and `History.tsx` with solid semantic `bg-primary`.
