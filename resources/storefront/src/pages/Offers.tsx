import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useI18n } from '@/i18n/I18nProvider';
import { useAsync } from '@/hooks/useAsync';
import { getOffers } from '@/services/content';
import { Badge, Breadcrumb, ButtonLink, ErrorState, Eyebrow, Img } from '@/components/ui';
import { FeaturedOfferSkeleton } from '@/components/ui/Skeleton';
import { cn, pad2 } from '@/lib/format';
import { routes } from '@/routes';
import type { Offer } from '@/types';

function useCountdown(endsAt?: string) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!endsAt) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [endsAt]);
  const diff = endsAt ? Math.max(0, new Date(endsAt).getTime() - now) : 0;
  const s = Math.floor(diff / 1000);
  return { ended: diff <= 0, days: Math.floor(s / 86400), hours: Math.floor((s % 86400) / 3600), minutes: Math.floor((s % 3600) / 60), seconds: s % 60 };
}

function FeaturedOffer({ offer }: { offer: Offer }) {
  const { d, l } = useI18n();
  const cd = useCountdown(offer.endsAt);
  const units = [
    { v: cd.days, l: d.offers.units.days },
    { v: cd.hours, l: d.offers.units.hours },
    { v: cd.minutes, l: d.offers.units.minutes },
    { v: cd.seconds, l: d.offers.units.seconds },
  ];
  const href = offer.carSlug ? routes.car(offer.carSlug) : routes.calculator;

  return (
    <section className="grid gap-8 lg:grid-cols-[minmax(0,824px)_360px] lg:justify-between">
      <figure className="flex flex-col gap-4">
        <Img
          src={offer.image}
          alt={l(offer.title)}
          priority
          sizes="(min-width: 1024px) 824px, 100vw"
          className={cn('aspect-[16/9] w-full rounded-[6px]', offer.imageFit === 'contain' ? 'bg-neutral object-contain' : 'object-cover')}
        />
        <figcaption className="text-sm text-graphite">{d.offers.caption}</figcaption>
      </figure>

      <div className="flex flex-col">
        <div className="flex items-center justify-between">
          <p className="flex items-center gap-2 text-sm text-graphite">
            <span className="size-1.5 rounded-full bg-brand" aria-hidden />
            {d.offers.featured}
          </p>
          {offer.badge && (
            <Badge tone="soft" className="px-5 py-1 text-brand-dark">
              {l(offer.badge)}
            </Badge>
          )}
        </div>
        <h2 className="mt-5 text-[28px] leading-[40px] font-bold sm:text-[34px] sm:leading-[46px] md:text-h1 md:leading-[52px]">{l(offer.title)}</h2>
        <p className="mt-2 text-lead text-ink/80">{l(offer.subtitle)}</p>

        {offer.endsAt && (
          <div className="my-8 border-y border-silver py-5">
            <p className="text-sm text-graphite">{cd.ended ? d.offers.ended : d.offers.endsIn}</p>
            <div className="mt-4 grid grid-cols-4" role="timer" aria-live="off">
              {units.map((u, i) => (
                <div key={u.l} className={cn('flex flex-col items-center gap-1', i > 0 && 'border-s border-silver')}>
                  <span className="latin text-h3 font-bold tabular-nums">{pad2(u.v)}</span>
                  <span className="text-xs text-graphite">{u.l}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <ButtonLink to={href} size="lg" className="self-start sm:min-w-[214px]">
          {d.offers.view}
        </ButtonLink>
      </div>
    </section>
  );
}

function OfferCard({ offer }: { offer: Offer }) {
  const { d, l } = useI18n();
  const cover = offer.imageFit === 'cover';
  return (
    <Link
      to={offer.carSlug ? routes.car(offer.carSlug) : routes.offers}
      className="group flex flex-col overflow-hidden rounded-[6px] border border-silver bg-white transition-shadow hover:shadow-[0_12px_32px_-18px_rgba(0,0,0,0.35)]"
    >
      <div className="aspect-[16/9] overflow-hidden bg-neutral">
        <Img
          src={offer.image}
          alt={l(offer.title)}
          sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw"
          className={cn('size-full transition-transform duration-500 group-hover:scale-[1.03]', cover ? 'object-cover' : 'object-contain p-4')}
        />
      </div>
      <div className="flex flex-col gap-1.5 px-6 py-5">
        <span className="text-xs text-brand-dark">{d.enums.offerTag[offer.tag]}</span>
        <h3 className="text-h3 font-bold">{l(offer.title)}</h3>
        <p className="text-sm text-graphite">{l(offer.subtitle)}</p>
      </div>
    </Link>
  );
}

export default function Offers() {
  const { d } = useI18n();
  const { data: offers, loading, error, reload } = useAsync(getOffers, []);
  const featured = offers?.find((o) => o.isFeatured);
  const others = offers?.filter((o) => !o.isFeatured) ?? [];

  return (
    <div>
      <section className="container-x pt-10 md:pt-[42px]">
        <div className="flex flex-col gap-4 border-b border-silver pb-7 md:flex-row md:items-end md:justify-between">
          <div className="flex flex-col gap-3">
            <Breadcrumb items={[{ label: d.common.home, to: routes.home }, { label: d.offers.breadcrumb }]} />
            <h1 className="text-[36px] leading-[48px] font-black sm:text-[44px] sm:leading-[56px] md:text-display md:leading-[84px]">{d.offers.title}</h1>
            <p className="text-lead text-graphite">{d.offers.subtitle}</p>
          </div>
          <Eyebrow className="latin mb-[60px] hidden md:flex">{d.offers.eyebrow}</Eyebrow>
        </div>
      </section>

      <div className="container-x py-8">
        {loading ? (
          <FeaturedOfferSkeleton />
        ) : error ? (
          <ErrorState onRetry={reload} />
        ) : featured ? (
          <FeaturedOffer offer={featured} />
        ) : (
          <Link to={routes.calculator} className="mx-auto block max-w-5xl overflow-hidden rounded-[10px] shadow-sm">
            <img
              src={`${import.meta.env.BASE_URL}images/banners/banner-najdi-16x9.webp`}
              alt={d.offers.title}
              width={1920}
              height={1080}
              className="h-auto w-full"
            />
          </Link>
        )}
      </div>

      {others.length > 0 && (
        <section className="container-x flex flex-col gap-6 border-t border-silver pt-6 pb-14">
          <h2 className="text-[28px] leading-[40px] font-bold md:text-h2 md:leading-h2">{d.offers.others}</h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {others.map((o) => (
              <OfferCard key={o.id} offer={o} />
            ))}
          </div>
        </section>
      )}

      <section className="container-x py-10">
        <Link to={routes.calculator} className="block overflow-hidden rounded-[10px] shadow-sm transition-transform duration-300 hover:scale-[1.005]">
          <img
            src={`${import.meta.env.BASE_URL}images/banners/banner-red-sky-16x9.webp`}
            alt={d.offers.title}
            width={1920}
            height={1080}
            loading="lazy"
            className="h-auto w-full"
          />
        </Link>
      </section>

      <section className="bg-neutral">
        <div className="container-x grid gap-10 py-12 lg:grid-cols-[minmax(0,1fr)_620px]">
          <div className="flex flex-col gap-4">
            <h2 className="text-[28px] leading-[40px] font-bold sm:text-[34px] sm:leading-[46px] md:text-h1 md:leading-h1">{d.offers.howTitle}</h2>
            <p className="text-lead text-graphite">{d.offers.howText}</p>
          </div>
          <ol className="border-b border-silver">
            {d.offers.steps.map((s, i) => (
              <li key={s.t} className="flex gap-6 border-t border-silver py-5">
                <span className="latin w-14 text-xs text-brand-dark">{pad2(i + 1)}</span>
                <div className="flex flex-col gap-1">
                  <p className="text-base font-semibold">{s.t}</p>
                  <p className="text-sm text-graphite">{s.d}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="bg-charcoal text-white">
        <div className="container-x flex flex-col gap-6 py-14 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-col gap-2">
            <h2 className="text-h3 font-bold md:text-[28px] md:leading-[40px]">{d.offers.helpTitle}</h2>
            <p className="text-sm text-white/80">{d.offers.helpText}</p>
          </div>
          <div className="flex items-center gap-12">
            <Link to={routes.cars} className="text-base font-semibold underline underline-offset-8 hover:text-tint">
              {d.common.browseCars}
            </Link>
            <ButtonLink to={routes.contact} size="lg" className="min-w-[180px]">
              {d.common.contactUs}
            </ButtonLink>
          </div>
        </div>
      </section>
    </div>
  );
}
