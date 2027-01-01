# Manager Inquiries CRM — Domain Forbidden Directives

1. Do not place controllers, services, repositories, DTOs, or entities directly in `manager-inquiries-crm/` root (Rule 0G-D).
2. Do not create `common/` or `shared/` folders under `manager-inquiries-crm/` (Rule 0A.2 WET).
3. Do not import sibling domains or sibling sub-modules directly (Rule 0A.2, 84).
4. Do not add `.forRoot()` / `.forRootAsync()` inside domain or sub-module definitions (Rule 0E).
5. Do not merge unrelated bounded contexts (e.g., members directory management) into CRM (Rule 0A.2 #13).
