// RESPONSIBILITY: Supplies optional verified public contact values; never exposes guessed business details.
// FLOW: Validated centralized env config -> contact section labels/actions.
import type { ComponentType } from 'react';
import { Mail, MapPin, Phone } from 'lucide-react';
import { env } from '@/config/env';

const emailAddress = (value: string | undefined): string | null =>
  value && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) ? value.trim() : null;
const phoneNumber = (value: string | undefined): string | null =>
  value && /^\+[1-9]\d{7,14}$/.test(value.trim()) ? value.trim() : null;

const validatedEmail = emailAddress(env.NEXT_PUBLIC_LANDING_EMAIL);
const validatedPhone = phoneNumber(env.NEXT_PUBLIC_LANDING_PHONE);
const email = validatedEmail ? `mailto:${validatedEmail}` : null;
const phone = validatedPhone ? `tel:${validatedPhone}` : null;
const address = env.NEXT_PUBLIC_LANDING_ADDRESS.trim() || null;

export const LANDING_CONTACT_DETAILS = [
  { icon: MapPin, titleKey: 'contact.details.location', text: address, href: null },
  { icon: Phone, titleKey: 'contact.details.phone', text: phone?.replace(/^tel:/, '') ?? null, href: phone },
  { icon: Mail, titleKey: 'contact.details.email', text: email?.replace(/^mailto:/, '') ?? null, href: email },
] as const satisfies readonly { icon: ComponentType<{ size?: number; className?: string; strokeWidth?: number }>; titleKey: string; text: string | null; href: string | null }[];
