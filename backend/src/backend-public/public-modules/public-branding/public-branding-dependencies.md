# Domain Dependencies — `public-branding`

- Authorized read-only `MASTER_DB` query across `platform_custom_domains` and `platform_gyms`.
- Zero mutations, zero events, zero sibling imports.
