// RESPONSIBILITY: Owns Hero-only static asset and KPI configuration for the public PublicLanding surface.
export const LANDING_HERO_IMAGE_ASSET = '/gym_hero.png' as const;

export const LANDING_HERO_STATS = [
  { valueKey: 'hero.statsValues.members', labelKey: 'hero.stats.members' },
  { valueKey: 'hero.statsValues.trainers', labelKey: 'hero.stats.trainers' },
  { valueKey: 'hero.statsValues.alwaysOpen', labelKey: 'hero.stats.alwaysOpen' },
  { valueKey: 'hero.statsValues.experience', labelKey: 'hero.stats.experience' },
] as const;
