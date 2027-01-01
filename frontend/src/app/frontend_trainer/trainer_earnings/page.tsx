// RESPONSIBILITY: Pure Trainer domain index; route work is owned by its autonomous submodule.
import { redirect } from 'next/navigation';
import { TRAINER_EARNINGS_OVERVIEW_AND_LEDGER_ROUTES } from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/config/trainer_earnings_overview_and_ledger.url_config';

export default function TrainerEarningsIndex() {
  redirect(TRAINER_EARNINGS_OVERVIEW_AND_LEDGER_ROUTES.LIST);
}
