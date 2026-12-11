// RESPONSIBILITY: Renders the facility gallery using optimized Next.js Image assets and accessible captions.
import Image from 'next/image';
import { getTranslations } from 'next-intl/server';
import { LANDING_GALLERY_ITEMS } from '@/app/frontend_public/public_landing/landing_experience/constants/PublicLandingGalleryConstants';

export default async function PublicLandingGallery() {
  const t = await getTranslations('LANDING');
  return (
    <section id="gallery" className="bg-page/60 px-4 py-20 sm:py-24">
      <div className="mx-auto max-w-7xl">
        <div className="mb-14 text-center">
          <div className="mb-5 inline-block rounded-full border border-purple-500/30 bg-purple-bg px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-purple-text">{t('gallery.eyebrow')}</div>
          <h2 className="mb-4 text-3xl font-black text-text-primary sm:text-5xl">{t('gallery.title')} <span className="landing-brand-text font-black">{t('gallery.titleHighlight')}</span></h2>
          <p className="mx-auto max-w-xl text-secondary">{t('gallery.description')}</p>
        </div>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {LANDING_GALLERY_ITEMS.map((item, idx) => (
            <figure key={item.src} className="group relative aspect-video overflow-hidden rounded-2xl border border-border bg-card/95 shadow-card motion-safe:transition-all motion-safe:duration-base motion-safe:hover:-translate-y-1 hover:border-primary/45 md:aspect-square">
              <div aria-hidden="true" className="landing-accent-bar pointer-events-none absolute inset-x-0 top-0 z-10 h-[2px]" />
              <div aria-hidden="true" className={`pointer-events-none absolute inset-0 ${idx === 0 ? 'bg-gradient-to-br from-orange-500/20 via-transparent to-pink-500/15' : idx === 1 ? 'bg-gradient-to-br from-sky-500/20 via-transparent to-indigo-500/15' : 'bg-gradient-to-br from-emerald-500/20 via-transparent to-teal-500/15'}`} />
              <Image src={item.src} alt={t(item.altKey)} fill sizes="(max-width: 768px) 100vw, 33vw" className="object-cover motion-safe:transition-transform motion-safe:duration-slow motion-safe:group-hover:scale-105" />
              <figcaption className="absolute inset-x-0 bottom-0 z-10 border-t border-border bg-header-translucent p-4 backdrop-blur-md"><span className="text-lg font-extrabold text-text-primary">{t(item.labelKey)}</span></figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
