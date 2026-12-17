// RESPONSIBILITY: Owns isolated mock fixture data strictly scoped to analytics_reports_cancellations.
import type { CancellationsRecord } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations/types/superadmin_analytics_reports_cancellations.types';

export const MOCK_SUPERADMIN_ANALYTICS_REPORTS_CANCELLATIONS: CancellationsRecord[] = [
  { id: 'ch1', gymName: 'Power Gym', ownerName: 'Bob Builder', plan: 'Enterprise', cancelledAt: '2026-09-15', reason: 'Too expensive', mrr: 1500000, daysActive: 650 },
  { id: 'ch2', gymName: 'Yoga Center', ownerName: 'Alice Yoga', plan: 'Basic', cancelledAt: '2026-09-12', reason: 'Closing business', mrr: 200000, daysActive: 300 },
  { id: 'ch3', gymName: 'Core Studio', ownerName: 'Cara Singh', plan: 'Pro', cancelledAt: '2026-09-08', reason: 'Low usage', mrr: 450000, daysActive: 410 },
  { id: 'ch4', gymName: 'Urban Strength', ownerName: 'Dan Khan', plan: 'Enterprise', cancelledAt: '2026-09-05', reason: 'Budget change', mrr: 980000, daysActive: 820 },
  { id: 'ch5', gymName: 'Pulse Fitness', ownerName: 'Eva Shah', plan: 'Basic', cancelledAt: '2026-08-28', reason: 'Business pause', mrr: 180000, daysActive: 220 },
  { id: 'ch6', gymName: 'Peak Performance', ownerName: 'Farhan Ali', plan: 'Pro', cancelledAt: '2026-08-20', reason: 'Competitor', mrr: 520000, daysActive: 530 },
];
