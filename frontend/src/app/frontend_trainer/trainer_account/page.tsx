import { redirect } from 'next/navigation';
import { TRAINER_ACCOUNT_NOTIFICATIONS_ROUTES } from '@/app/frontend_trainer/trainer_account/account_notifications/config/trainer_account_notifications.url_config';

export default function TrainerDomainIndex() {
  redirect(TRAINER_ACCOUNT_NOTIFICATIONS_ROUTES.LIST);
}
