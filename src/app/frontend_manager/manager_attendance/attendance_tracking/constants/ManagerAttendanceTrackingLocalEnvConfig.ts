// RESPONSIBILITY: Validates public Manager runtime configuration once at the application boundary.

import { managerPublicEnvSchema } from '@/app/frontend_manager/manager_attendance/attendance_tracking/schemas/ManagerAttendanceTrackingLocalEnvSchema';

const parsedManagerPublicEnvResult = managerPublicEnvSchema.safeParse({
  NEXT_PUBLIC_GYM_NAME: process.env.NEXT_PUBLIC_GYM_NAME,
  NEXT_PUBLIC_GYM_PHONE: process.env.NEXT_PUBLIC_GYM_PHONE,
  NEXT_PUBLIC_GYM_GST: process.env.NEXT_PUBLIC_GYM_GST,
  NEXT_PUBLIC_GYM_ADDRESS: process.env.NEXT_PUBLIC_GYM_ADDRESS,
  NEXT_PUBLIC_CURRENCY_CODE: process.env.NEXT_PUBLIC_CURRENCY_CODE,
  NEXT_PUBLIC_MANAGER_DEMO_MODE: process.env.NEXT_PUBLIC_MANAGER_DEMO_MODE,
  NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
});

const managerRuntimeProduction = process.env.NODE_ENV === 'production';

if (!parsedManagerPublicEnvResult.success && managerRuntimeProduction) {
  throw new Error('[ManagerEnvConfig] Invalid public environment configuration. Check the documented NEXT_PUBLIC_* variables.');
}

const parsedManagerPublicEnv = parsedManagerPublicEnvResult.success
  ? parsedManagerPublicEnvResult.data
  : {
      NEXT_PUBLIC_GYM_NAME: '',
      NEXT_PUBLIC_GYM_PHONE: '',
      NEXT_PUBLIC_GYM_GST: '',
      NEXT_PUBLIC_GYM_ADDRESS: '',
      NEXT_PUBLIC_CURRENCY_CODE: 'INR',
      NEXT_PUBLIC_MANAGER_DEMO_MODE: 'false' as const,
      NEXT_PUBLIC_API_URL: undefined,
    };

export const ManagerEnvConfig = {
  gymName: parsedManagerPublicEnv.NEXT_PUBLIC_GYM_NAME,
  gymPhone: parsedManagerPublicEnv.NEXT_PUBLIC_GYM_PHONE,
  gymGstNumber: parsedManagerPublicEnv.NEXT_PUBLIC_GYM_GST,
  gymAddress: parsedManagerPublicEnv.NEXT_PUBLIC_GYM_ADDRESS,
  currencyCode: parsedManagerPublicEnv.NEXT_PUBLIC_CURRENCY_CODE,
  demoMode: !managerRuntimeProduction && parsedManagerPublicEnv.NEXT_PUBLIC_MANAGER_DEMO_MODE === 'true',
  apiBaseUrl: parsedManagerPublicEnv.NEXT_PUBLIC_API_URL ?? '/api/v1',
  isProduction: managerRuntimeProduction,
} as const;
