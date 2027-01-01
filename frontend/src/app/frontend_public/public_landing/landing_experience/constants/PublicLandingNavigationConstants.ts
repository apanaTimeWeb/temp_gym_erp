// RESPONSIBILITY: Stores public navigation link contracts and validated build-time external destinations.
import { Camera, Globe, Hash, Play } from 'lucide-react';
import { env } from '@/config/env';
import { PUBLIC_LANDING_EXPERIENCE_ROUTES } from '@/app/frontend_public/public_landing/landing_experience/config/public_landing_experience.url_config';

const trustedProfile = (value: string | undefined, host: string): string | null => {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || (url.hostname !== host && !url.hostname.endsWith(`.${host}`))) return null;
    if (url.username || url.password || url.pathname === '/' || url.pathname === '') return null;
    return url.toString();
  } catch { return null; }
};

const emailAddress = (value: string | undefined): string | null =>
  value && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) ? value.trim() : null;

const validatedEmail = emailAddress(env.NEXT_PUBLIC_LANDING_EMAIL);
export const LANDING_NEWSLETTER_DESTINATION = validatedEmail ? `mailto:${validatedEmail}` : null;
export const LANDING_LOGO_ASSET = '/gym-brand-icon.svg' as const;

export const LANDING_NAVIGATION_LINKS = [
  { labelKey: 'navigation.about', href: PUBLIC_LANDING_EXPERIENCE_ROUTES.ANCHORS.ABOUT },
  { labelKey: 'navigation.plans', href: PUBLIC_LANDING_EXPERIENCE_ROUTES.ANCHORS.PLANS },
  { labelKey: 'navigation.trainers', href: PUBLIC_LANDING_EXPERIENCE_ROUTES.ANCHORS.TRAINERS },
  { labelKey: 'navigation.services', href: PUBLIC_LANDING_EXPERIENCE_ROUTES.ANCHORS.SERVICES },
  { labelKey: 'navigation.schedule', href: PUBLIC_LANDING_EXPERIENCE_ROUTES.ANCHORS.SCHEDULE },
  { labelKey: 'navigation.booking', href: PUBLIC_LANDING_EXPERIENCE_ROUTES.ANCHORS.BOOKING },
  { labelKey: 'navigation.gallery', href: PUBLIC_LANDING_EXPERIENCE_ROUTES.ANCHORS.GALLERY },
] as const;

export const LANDING_MOBILE_NAVIGATION_LINKS = [
  ...LANDING_NAVIGATION_LINKS,
  { labelKey: 'navigation.contact', href: PUBLIC_LANDING_EXPERIENCE_ROUTES.ANCHORS.CONTACT },
] as const;

export const LANDING_FOOTER_QUICK_LINKS = [
  { labelKey: 'footer.quickLinks.about', href: PUBLIC_LANDING_EXPERIENCE_ROUTES.ANCHORS.ABOUT },
  { labelKey: 'footer.quickLinks.plans', href: PUBLIC_LANDING_EXPERIENCE_ROUTES.ANCHORS.PLANS },
  { labelKey: 'footer.quickLinks.trainers', href: PUBLIC_LANDING_EXPERIENCE_ROUTES.ANCHORS.TRAINERS },
  { labelKey: 'footer.quickLinks.schedule', href: PUBLIC_LANDING_EXPERIENCE_ROUTES.ANCHORS.SCHEDULE },
  { labelKey: 'footer.quickLinks.gallery', href: PUBLIC_LANDING_EXPERIENCE_ROUTES.ANCHORS.GALLERY },
  { labelKey: 'footer.quickLinks.contact', href: PUBLIC_LANDING_EXPERIENCE_ROUTES.ANCHORS.CONTACT },
] as const;

export const LANDING_FOOTER_PROGRAM_LINKS = [
  { labelKey: 'services.items.bodybuilding.title', href: PUBLIC_LANDING_EXPERIENCE_ROUTES.ANCHORS.SERVICE_BODYBUILDING },
  { labelKey: 'services.items.weightLoss.title', href: PUBLIC_LANDING_EXPERIENCE_ROUTES.ANCHORS.SERVICE_WEIGHT_LOSS },
  { labelKey: 'services.items.weightGain.title', href: PUBLIC_LANDING_EXPERIENCE_ROUTES.ANCHORS.SERVICE_WEIGHT_GAIN },
  { labelKey: 'services.items.cardio.title', href: PUBLIC_LANDING_EXPERIENCE_ROUTES.ANCHORS.SERVICE_CARDIO },
  { labelKey: 'services.items.crossfit.title', href: PUBLIC_LANDING_EXPERIENCE_ROUTES.ANCHORS.SERVICE_CROSSFIT },
  { labelKey: 'services.items.yoga.title', href: PUBLIC_LANDING_EXPERIENCE_ROUTES.ANCHORS.SERVICE_YOGA },
  { labelKey: 'services.items.zumba.title', href: PUBLIC_LANDING_EXPERIENCE_ROUTES.ANCHORS.SERVICE_ZUMBA },
  { labelKey: 'services.items.personalTraining.title', href: PUBLIC_LANDING_EXPERIENCE_ROUTES.ANCHORS.SERVICE_PERSONAL_TRAINING },
  { labelKey: 'services.items.dietPlan.title', href: PUBLIC_LANDING_EXPERIENCE_ROUTES.ANCHORS.SERVICE_DIET_PLAN },
] as const;

export const LANDING_SOCIAL_LINKS = [
  { labelKey: 'footer.social.facebook', href: trustedProfile(env.NEXT_PUBLIC_LANDING_FACEBOOK_URL, 'facebook.com'), icon: Globe, className: 'landing-social-facebook' },
  { labelKey: 'footer.social.instagram', href: trustedProfile(env.NEXT_PUBLIC_LANDING_INSTAGRAM_URL, 'instagram.com'), icon: Camera, className: 'landing-social-instagram' },
  { labelKey: 'footer.social.x', href: trustedProfile(env.NEXT_PUBLIC_LANDING_X_URL, 'x.com'), icon: Hash, className: 'landing-social-x' },
  { labelKey: 'footer.social.youtube', href: trustedProfile(env.NEXT_PUBLIC_LANDING_YOUTUBE_URL, 'youtube.com'), icon: Play, className: 'landing-social-youtube' },
] as const;
