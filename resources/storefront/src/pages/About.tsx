import { useState } from 'react';
import { useI18n } from '@/i18n/I18nProvider';
import { useAsync } from '@/hooks/useAsync';
import { getCustomerVideos, getPartners, getTestimonials } from '@/services/content';
import { ButtonLink, Chevron, Eyebrow, Img } from '@/components/ui';
import { cn, pad2 } from '@/lib/format';
import { routes } from '@/routes';

function VideoCarousel() {
  const { d, l } = useI18n();
  const { data: videos } = useAsync(getCustomerVideos, []);
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(false);
  if (!videos?.length) return null;
  const total = videos.length;

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex gap-4">
        {videos.map((v, i) => {
          const isActive = i === active;
          return (
            <button
              key={v.id}
              onClick={() => {
                setActive(i);
                setPlaying(isActive && !!v.src ? !playing : false);
              }}
              className={cn(
                'relative flex h-[290px] w-[200px] items-center justify-center overflow-hidden rounded-[6px] border-2 bg-white transition-colors',
                isActive ? 'border-brand' : 'border-silver',
              )}
              aria-label={l(v.title)}
            >
              {v.poster ? (
                <>
                  {playing && isActive && v.src ? (
                    <video src={v.src} autoPlay controls className="size-full object-cover" />
                  ) : (
                    <Img src={v.poster} alt={l(v.title)} className="size-full object-cover" />
                  )}
                  <span className="absolute flex size-12 items-center justify-center rounded-full bg-white shadow-lg">
                    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden>
                      <path d="M7 4.5v15l13-7.5z" fill="#1e1e1e" />
                    </svg>
                  </span>
                </>
              ) : (
                <span className="flex flex-col items-center gap-1 px-4 text-center">
                  <span className="text-sm font-semibold">{l(v.title)}</span>
                  <span className="text-xs text-graphite">{d.about.videoSoon}</span>
                </span>
              )}
            </button>
          );
        })}
      </div>
      <div className="flex items-center gap-3">
        <button
          onClick={() => setActive((a) => (a + 1) % total)}
          className="flex size-8 items-center justify-center rounded-full border border-silver bg-white"
          aria-label="next"
        >
          <Chevron className="rotate-90 ltr:-rotate-90" />
        </button>
        <span className="latin text-sm font-semibold">
          {pad2(active + 1)} / {pad2(total)}
        </span>
      </div>
      <p className="text-lead text-ink/80">{d.about.videosCaption}</p>
    </div>
  );
}

export default function About() {
  const { d, l } = useI18n();
  const { data: partners } = useAsync(getPartners, []);
  const { data: testimonials } = useAsync(getTestimonials, []);

  const pillars = [
    { t: d.about.vision, d: d.about.visionText },
    { t: d.about.mission, d: d.about.missionText },
    { t: d.about.values, d: d.about.valuesText },
  ];

  return (
    <div>
      {/* Hero */}
      <section className="container-x pt-12 md:pt-[62px]">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="flex flex-col gap-2">
            <Eyebrow>{d.about.eyebrow}</Eyebrow>
            <h1 className="text-[36px] leading-[48px] font-black sm:text-[44px] sm:leading-[56px] md:text-display md:leading-[84px]">{d.about.title}</h1>
          </div>
          <p className="text-lead whitespace-pre-line text-ink/80 md:mb-4">{d.about.intro}</p>
        </div>
        <Img
          src={`${import.meta.env.BASE_URL}images/cars/jetour-g700-studio.webp`}
          alt={d.brandName}
          loading="eager"
          className="mt-4 aspect-[1312/455] w-full rounded-[6px] object-cover"
        />
        <p className="mt-3 text-sm text-graphite">{d.about.caption}</p>
      </section>

      {/* Story */}
      <section className="container-x pt-16">
        <div className="grid gap-10 border-t border-silver pt-12 lg:grid-cols-[minmax(0,1fr)_780px]">
          <div className="flex flex-col gap-3">
            <Eyebrow>{d.about.storyEyebrow}</Eyebrow>
            <h2 className="text-[28px] leading-[40px] font-bold sm:text-[34px] sm:leading-[46px] md:text-h1 md:leading-[52px]">{d.about.storyTitle}</h2>
          </div>
          <dl>
            {pillars.map((p, i) => (
              <div key={p.t} className={cn('grid gap-2 py-5 sm:grid-cols-[150px_minmax(0,1fr)] sm:gap-10', i > 0 && 'border-t border-silver')}>
                <dt className="text-h3 font-bold">{p.t}</dt>
                <dd className="text-lead text-ink/80">{p.d}</dd>
              </div>
            ))}
          </dl>
        </div>

        {/* Stats */}
        <div className="mt-8 grid grid-cols-2 gap-6 border-y border-silver py-8 md:grid-cols-4">
          {d.about.stats.map((s) => (
            <div key={s.l} className="flex flex-col items-start gap-1 md:items-center md:first:items-start md:last:items-end">
              <bdi dir="ltr" className="latin text-[44px] leading-[52px] font-bold">{s.v}</bdi>
              <span className="text-sm text-graphite">{s.l}</span>
            </div>
          ))}
        </div>

        {/* Partners */}
        <div className="grid items-center gap-8 py-12 lg:grid-cols-[260px_minmax(0,1fr)]">
          <div>
            <h2 className="text-h3 leading-[34px] font-bold md:text-[28px]">{d.about.partnersTitle}</h2>
            <p className="text-sm text-graphite">{d.about.partnersText}</p>
          </div>
          <div className="grid grid-cols-3 items-center gap-6 md:grid-cols-5">
            {partners?.map((p) => (
              <Img key={p.id} src={p.logo} alt={p.name} title={p.name} className="mx-auto h-[60px] w-[150px] object-contain grayscale-0 transition hover:scale-105" />
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="bg-neutral">
        <div className="container-x flex flex-col gap-8 py-16">
          <div className="flex flex-col gap-2">
            <Eyebrow>{d.about.testimonialsEyebrow}</Eyebrow>
            <h2 className="text-[28px] leading-[40px] font-bold sm:text-[34px] sm:leading-[46px] md:text-h1 md:leading-[56px]">{d.about.testimonialsTitle}</h2>
          </div>
          <div className="grid items-start gap-12 lg:grid-cols-[minmax(0,1fr)_420px]">
            <div className="border-b border-silver">
              {testimonials?.map((t) => (
                <figure key={t.id} className="flex flex-col gap-3 border-t border-silver py-6">
                  <blockquote className="text-lead leading-[32px]">{l(t.quote)}</blockquote>
                  <figcaption className="flex items-baseline gap-3">
                    <span className="text-base font-bold">{l(t.name)}</span>
                    <span className="text-sm text-graphite">{l(t.role)}</span>
                  </figcaption>
                </figure>
              ))}
            </div>
            <VideoCarousel />
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="container-x flex flex-col gap-6 py-16 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-col gap-2">
          <h2 className="text-[28px] leading-[40px] font-bold sm:text-[34px] sm:leading-[46px] md:text-h1 md:leading-h1">{d.about.ctaTitle}</h2>
          <p className="text-lead text-graphite">{d.about.ctaText}</p>
        </div>
        <div className="flex gap-4">
          <ButtonLink to={routes.calculator} size="lg" className="min-w-[198px]">
            {d.about.applyFinance}
          </ButtonLink>
          <ButtonLink to={routes.contact} variant="outline" size="lg" className="min-w-[150px]">
            {d.common.contactUs}
          </ButtonLink>
        </div>
      </section>
    </div>
  );
}
