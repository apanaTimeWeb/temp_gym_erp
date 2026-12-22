import { UserX, TrendingDown, RotateCcw, Clock } from 'lucide-react';
import {
  ManagerCommunicationsCampaignsFormatNumber,
  ManagerCommunicationsCampaignsFormatPercent,
} from '@/app/frontend_manager/manager_communications/communications_churn_recovery/utils/ManagerCommunicationsChurnRecoveryFormatters';
import type { ChurnKPIData } from '@/app/frontend_manager/manager_communications/communications_churn_recovery/types/manager_communications_communications_churn_recovery.types';

/**
 * @description Defines KPI summary cards for communications churn recovery with localized label keys and locale-aware formatters.
 * @dependencies Uses local formatters and ChurnKPIData types.
 * @edge-case Passes current active locale into Intl formatters so numbering and decimal separators match active language.
 */
export const MANAGER_CHURN_RECOVERY_KPI_CARDS = [
  {
    key: 'totalChurned' as keyof ChurnKPIData,
    labelKey: 'COPY_CHURN_KPI_TOTAL_LOST',
    icon: UserX,
    iconBg: 'bg-danger-bg',
    iconColor: 'text-danger-text',
    format: (v: number, locale: string) => ManagerCommunicationsCampaignsFormatNumber(v, locale),
  },
  {
    key: 'churnedThisMonth' as keyof ChurnKPIData,
    labelKey: 'COPY_CHURN_KPI_LOST_MONTH',
    icon: TrendingDown,
    iconBg: 'bg-warning-bg',
    iconColor: 'text-warning-text',
    format: (v: number, locale: string) => ManagerCommunicationsCampaignsFormatNumber(v, locale),
  },
  {
    key: 'recoveryRate' as keyof ChurnKPIData,
    labelKey: 'COPY_CHURN_KPI_RECOVERY_RATE',
    icon: RotateCcw,
    iconBg: 'bg-success-bg',
    iconColor: 'text-success-text',
    format: (v: number, locale: string) => ManagerCommunicationsCampaignsFormatPercent(v, locale),
  },
  {
    key: 'avgDaysSinceExit' as keyof ChurnKPIData,
    labelKey: 'COPY_CHURN_KPI_AVG_DAYS',
    icon: Clock,
    iconBg: 'bg-info-bg',
    iconColor: 'text-info-text',
    format: (v: number, locale: string) => ManagerCommunicationsCampaignsFormatNumber(v, locale),
    unitKey: 'COPY_DAYS_SHORT',
  },
] as const;
