import { redirect } from 'next/navigation';
import { TRAINER_OPERATIONS_MEMBER_ATTENDANCE_ROUTES } from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/config/trainer_operations_member_attendance.url_config';

export default function TrainerDomainIndex(){redirect(TRAINER_OPERATIONS_MEMBER_ATTENDANCE_ROUTES.LIST);}
