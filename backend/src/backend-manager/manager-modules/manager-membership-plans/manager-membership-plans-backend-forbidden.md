# Domain Forbidden Rules — `manager-membership-plans`

1. Never place business DTOs, entities, controllers, services, or repositories directly in `manager-membership-plans/`.
2. Never duplicate DDL ownership of `membership_plans` (`admin-billing`) or `members` (`admin-members`).
3. Never import sibling business modules directly.
4. Never bypass blacklisted-member, freeze-policy, or plan-in-use conflict guards.
5. Never alter applied migrations or store floating-point monetary amounts.
