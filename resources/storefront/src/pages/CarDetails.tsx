import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useI18n } from '@/i18n/I18nProvider';
import { useAsync } from '@/hooks/useAsync';
import { getCar } from '@/services/cars';
import { Arrow, ArrowLink, ButtonLink, ErrorState, Img } from '@/components/ui';
import { CarDetailsSkeleton } from '@/components/ui/Skeleton';
import { useFinanceConfig } from '@/hooks/useFinanceConfig';
import { DEFAULT_DOWN_PCT, DEFAULT_TERM, estimateFinance } from '@/lib/finance';
import { cn, formatNumber } from '@/lib/format';
import { routes } from '@/routes';
import type { CarImage } from '@/types';
import NotFound from './NotFound';

/** Background-removed images are shown in full on the stage; photos (fit=cover) fill the frame */
const isCutout = (img?: CarImage) => (img?.fit ?? 'contain') === 'contain';

export default function CarDetails() {
  const { slug = '' } = useParams();
  const { d, l, fmt } = useI18n();
  const { data: car, loading, error, reload } = useAsync(() => getCar(slug), [slug]);
  const { annualRate } = useFinanceConfig();
  const [active, setActive] = useState(0);
  const [tab, setTab] = useState<'exterior' | 'interior'>('exterior');

  useEffect(() => {
    setActive(0);
    setTab('exterior');
  }, [slug]);

  if (loading) return <CarDetailsSkeleton />;
  if (error) return <ErrorState onRetry={reload} />;
  if (!car) return <NotFound message={d.car.notFound} />;

  // The main (background-removed) image leads the strip when the gallery does not already contain it.
  const mainImage: CarImage[] =
    car.image && !car.gallery.exterior.some((g) => g.src === car.image) ? [{ src: car.image, label: { ar: car.model, en: car.model }, fit: 'contain' }] : [];
  const thumbs: CarImage[] = [...mainImage, ...car.gallery.exterior.slice(0, 3), ...car.gallery.interior.slice(0, 1)].slice(0, 4);
  const stageImg: CarImage = thumbs[active] ?? { src: car.image, label: { ar: '', en: '' } };
  const stage = stageImg.src;
  const est = estimateFinance(car.price, Math.round((car.price * DEFAULT_DOWN_PCT) / 100), DEFAULT_TERM, annualRate);
  // Fall back to the other tab when the chosen one has no photos (e.g. a car with interior photos only).
  const photos = car.gallery[tab].length ? car.gallery[tab] : car.gallery[tab === 'exterior' ? 'interior' : 'exterior'];
  const availabilityTone = car.availability === 'available' ? 'bg-white text-ink' : 'bg-tint text-brand-dark';

  const specsA = [
    [d.car.specs.engine, car.engine, true],
    [d.car.specs.power, `${car.horsepower} HP`, true],
    [d.car.specs.fuel, d.enums.fuel[car.fuel], false],
    [d.car.specs.seats, fmt(d.common.seats, { n: car.seats }), false],
  ] as const;
  const specsB = [
    [d.car.specs.category, d.enums.category[car.category], false],
    [d.car.specs.transmission, d.enums.transmission[car.transmission], false],
    [d.car.specs.year, String(car.year), true],
    [d.car.specs.availability, d.enums.availability[car.availability], false],
  ] as const;

  return (
    <div>
      {/* Title + gallery */}
      <section className="bg-neutral pb-8">
        <div className="container-x flex flex-col gap-6 pt-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-3">
                <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-semibold', availabilityTone)}>{d.enums.availability[car.availability]}</span>
                <span className="latin text-sm font-medium text-graphite">
                  {car.brand.name} · {car.year}
                </span>
              </div>
              <h1 className="latin text-[40px] leading-[1.1] font-black md:text-display md:leading-display">{car.model}</h1>
            </div>
            <Link to={routes.cars} className="flex shrink-0 items-center gap-2 text-sm hover:text-brand-dark">
              {d.car.allCars}
              <Arrow />
            </Link>
          </div>

          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_186px] lg:gap-8">
            <div
              className={cn(
                'relative flex aspect-[16/10] items-center justify-center overflow-hidden rounded-[8px]',
                isCutout(stageImg) ? 'bg-[radial-gradient(ellipse_at_40%_20%,#c9a227_0%,#6b5410_35%,#1e1e1e_75%)]' : 'bg-[#e4e4e2]',
              )}
            >
              <Img
                key={stage}
                src={stage}
                alt={`${car.brand.name} ${car.model}`}
                priority
                sizes="(min-width: 1024px) 60vw, 100vw"
                className={cn('animate-fade-in', isCutout(stageImg) ? 'max-h-[75%] w-[75%] object-contain drop-shadow-2xl' : 'size-full object-contain')}
              />
            </div>
            <div className="grid grid-cols-4 gap-2.5 lg:grid-cols-1 lg:content-start">
              {thumbs.map((t, i) => (
                <button
                  key={i}
                  onClick={() => setActive(i)}
                  className={cn(
                    'aspect-[4/3] overflow-hidden rounded-[6px] border-2 bg-[#e4e4e2] transition-colors',
                    i === active ? 'border-brand' : 'border-transparent hover:border-silver',
                  )}
                  aria-label={l(t.label)}
                  aria-pressed={i === active}
                >
                  <Img src={t.src} alt={l(t.label)} sizes="180px" className={cn('size-full', isCutout(t) ? 'bg-white object-contain' : 'object-cover object-[center_58%]')} />
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Price bar */}
      <section className="container-x">
        <div className="flex flex-col gap-6 border-b border-silver py-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-8">
            <div>
              <p className="text-xs text-graphite">{d.common.cashPrice}</p>
              <p className="flex items-baseline gap-2">
                <span className="latin text-[44px] leading-[56px] font-black">{formatNumber(car.price)}</span>
                <span className="text-sm text-graphite">{d.currencyLong}</span>
              </p>
            </div>
            <span className="hidden h-14 w-px bg-silver sm:block" />
            <div>
              <p className="text-xs text-graphite">{d.car.estimatedMonthly}</p>
              <p className="flex items-baseline gap-2">
                <span className="latin text-h3 font-bold">{formatNumber(est.monthly)}</span>
                <span className="text-xs text-graphite">{d.car.perMonth}</span>
              </p>
              <p className="text-xs text-graphite">{fmt(d.car.termNote, { n: DEFAULT_TERM, rate: annualRate })}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <ButtonLink to={routes.calculatorFor(car.slug)} variant="outline" className="min-w-[172px] border-ink">
              {d.car.applyFinance}
            </ButtonLink>
            <ButtonLink to={routes.calculatorFor(car.slug)} className="min-w-[158px]">
              {d.car.reserve}
            </ButtonLink>
          </div>
        </div>
      </section>

      {/* Compare strip */}
      <section className="mt-5 bg-neutral">
        <div className="container-x flex flex-col gap-4 py-7 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-h3 font-semibold">{d.car.compareBefore}</h2>
          <div className="flex items-center gap-6">
            <ArrowLink to={routes.calculatorFor(car.slug)}>{d.car.calculator}</ArrowLink>
            <ButtonLink to={routes.compareWith(car.slug)} variant="outline" className="min-w-[194px] border-ink">
              {d.car.compareWith}
            </ButtonLink>
          </div>
        </div>
      </section>

      {/* Cabin */}
      {car.cabinHighlights.length > 0 && (
        <section className="bg-charcoal py-9 text-white">
          <div className="container-x grid items-center gap-10 lg:grid-cols-2">
            <div className="flex flex-col gap-5">
              <h2 className="text-[28px] leading-[40px] font-bold md:text-h2 md:leading-h2">{d.car.cabinTitle}</h2>
              <ul className="flex flex-col gap-4 text-lead">
                {car.cabinHighlights.map((h, i) => (
                  <li key={i}>{l(h)}</li>
                ))}
              </ul>
            </div>
            {car.cabinImage && <Img src={car.cabinImage} alt={d.car.cabinTitle} className="aspect-[16/9] w-full rounded-[8px] object-cover" />}
          </div>
        </section>
      )}

      {/* Photos */}
      {photos.length > 0 && (
      <section className="container-x flex flex-col gap-6 pt-14">
        <h2 className="text-[28px] leading-[40px] font-bold md:text-h2 md:leading-h2">{d.car.photosTitle}</h2>
        <div className="flex gap-2 border-b border-neutral">
          {(['exterior', 'interior'] as const).map((k) =>
            car.gallery[k].length === 0 ? null : (
              <button
                key={k}
                onClick={() => setTab(k)}
                className={cn(
                  '-mb-px border-b-2 px-4 pb-3 text-base font-semibold transition-colors',
                  tab === k ? 'border-brand-dark text-brand-dark' : 'border-transparent text-graphite hover:text-ink',
                )}
              >
                {k === 'exterior' ? d.car.exterior : d.car.interior}
              </button>
            ),
          )}
        </div>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {photos.map((p, i) => (
            <figure key={`${tab}-${i}`} className="flex animate-fade-in flex-col gap-3">
              <Img
                src={p.src}
                alt={l(p.label)}
                sizes="(min-width: 1024px) 300px, 50vw"
                className={cn('aspect-[4/3] w-full rounded-[6px]', isCutout(p) ? 'bg-neutral object-contain p-2' : 'object-cover object-[center_58%]')}
              />
              <figcaption className="text-sm text-graphite">{l(p.label)}</figcaption>
            </figure>
          ))}
        </div>
      </section>
      )}

      {/* Specs */}
      <section className="container-x flex flex-col gap-6 pt-16">
        <h2 className="text-[28px] leading-[40px] font-bold md:text-h2 md:leading-h2">{d.car.specsTitle}</h2>
        <div className="grid gap-x-12 md:grid-cols-2">
          {[specsA, specsB].map((col, ci) => (
            <dl key={ci} className="border-t border-neutral">
              {col.map(([k, v, latin]) => (
                <div key={k} className="flex items-center justify-between border-b border-neutral py-3.5">
                  <dt className="text-sm text-graphite">{k}</dt>
                  <dd className={cn('text-base font-semibold', latin && 'latin')}>{latin ? <bdi dir="ltr">{v}</bdi> : v}</dd>
                </div>
              ))}
            </dl>
          ))}
        </div>
      </section>

      {/* Features */}
      {car.features.length > 0 && (
        <section className="container-x flex flex-col gap-6 pt-12 pb-16">
          <h2 className="text-h3 font-bold md:text-[28px] md:leading-[40px]">{d.car.featuresTitle}</h2>
          <ul className="grid gap-x-12 md:grid-cols-2">
            {car.features.map((f, i) => (
              <li key={i} className="border-t border-neutral py-3.5 text-sm font-medium last:border-b md:[&:nth-last-child(2)]:border-b">
                {l(f)}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
