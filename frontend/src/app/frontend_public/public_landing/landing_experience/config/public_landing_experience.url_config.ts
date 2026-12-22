// RESPONSIBILITY: Single source of truth for landing_experience frontend routes and 1:1 owned backend API endpoints.
// FLOW: Components/constants -> PUBLIC_LANDING_EXPERIENCE_ROUTES -> Next.js navigation; this UI submodule owns zero backend API routes.

export const PUBLIC_LANDING_EXPERIENCE_ROUTES = {
  LANDING: '/frontend_public/public_landing',
  ERP_LOGIN: '/frontend_auth/auth_login/login_credentials_and_demo_access',
  SAAS_LOGIN: '/frontend_auth/auth_login/login_credentials_and_demo_access',
  ANCHORS: {
    HOME: '#home',
    ABOUT: '#about',
    BMI: '#bmi',
    SERVICES: '#services',
    PLANS: '#plans',
    SCHEDULE: '#schedule',
    TRAINERS: '#trainers',
    GALLERY: '#gallery',
    TESTIMONIALS: '#testimonials',
    CONTACT: '#contact',
    BOOKING: '#booking',
    TRANSFORMATIONS: '#transformations',
    SERVICE_BODYBUILDING: '#service-bodybuilding',
    SERVICE_WEIGHT_LOSS: '#service-weight-loss',
    SERVICE_WEIGHT_GAIN: '#service-weight-gain',
    SERVICE_CARDIO: '#service-cardio',
    SERVICE_CROSSFIT: '#service-crossfit',
    SERVICE_YOGA: '#service-yoga',
    SERVICE_ZUMBA: '#service-zumba',
    SERVICE_PERSONAL_TRAINING: '#service-personal-training',
    SERVICE_DIET_PLAN: '#service-diet-plan',
  },
} as const;

export const PUBLIC_LANDING_EXPERIENCE_API = {} as const;
