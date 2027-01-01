# Domain Forbidden Rules: `admin-settings`

1. Zero controllers, services, repositories, entities, or DTOs directly at domain root.
2. Zero sibling business module injections or duplicate table ownership.
3. Zero `.forRoot()` / `.forRootAsync()` bootstrap calls.
