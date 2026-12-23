# superadmin-affiliates — Domain Feature Overview

Pure aggregator domain (`SuperadminAffiliatesModule`) mounting static routes ahead of parameterized routes:

- `affiliates-payout-history/` (`Unit 04`): Active — owns `MASTER_DB.platform_affiliate_payouts` (`BIGINT`, `method`) and `GET /api/v1/superadmin/affiliates/payout-history` (mounted **first**).
- `affiliates-management/` (`Unit 03`): Active — owns `MASTER_DB.platform_affiliates` and `/api/v1/superadmin/affiliates*` (mounted **second**).
