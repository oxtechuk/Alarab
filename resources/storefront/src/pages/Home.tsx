import { useMemo, useState, type CSSProperties } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useI18n } from '@/i18n/I18nProvider';
import { useAsync } from '@/hooks/useAsync';
import { getBrandCars, getBrands, getFeaturedCars } from '@/services/cars';
import { getSlides } from '@/services/content';
import { Arrow, ArrowLink, Button, ButtonLink, ErrorState, Img, SelectField } from '@/components/ui';
import { BrandsSkeleton, CarGridSkeleton, HeroSkeleton, TableRowsSkeleton } from '@/components/ui/Skeleton';
import CarCard, { useCarText } from '@/components/cars/CarCard';
import { cn } from '@/lib/format';
import { routes } from '@/routes';
import type { CarCategory, FuelType } from '@/types';

function HeroCarousel() {
  const { d, l } = useI18n();
  const { data: slides, loading } = useAsync(getSlides, []);
  const [index, setIndex] = useState(0);
  if (loading) return <HeroSkeleton />;
  if (!slides?.length) return <div className="h-[460px] bg-ink md:h-[584px]" />;
  const s = slides[Math.min(index, slides.length - 1)];
  const total = slides.length;
  const go = (delta: number) => setIndex((i) => (i + delta + total) % total);

  if (s.isBanner) {
    const side =
      'absolute top-1/2 z-10 flex size-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm transition-colors hover:bg-white hover:text-ink md:size-12';
    return (
      <section className="relative overflow-hidden bg-ink" aria-roledescription="carousel">
        <Link to={s.cta.href} className="block" aria-label={l(s.title)}>
          <picture key={s.id}>
            {s.mobileImage && <source media="(max-width: 767px)" srcSet={s.mobileImage} />}
            <img src={s.image} alt={l(s.title)} fetchPriority="high" decoding="async" className="block h-auto w-full animate-fade-in" />
          </picture>
        </Link>
        {total > 1 && (
          <>
            <button onClick={() => go(-1)} aria-label={d.home.prevSlide} className={cn(side, 'start-3 md:start-6')}>
              <svg viewBox="0 0 24 24" className="size-5 rtl:rotate-180" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m15 18-6-6 6-6" />
              </svg>
            </button>
            <button onClick={() => go(1)} aria-label={d.home.nextSlide} className={cn(side, 'end-3 md:end-6')}>
              <svg viewBox="0 0 24 24" className="size-5 rtl:rotate-180" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m9 18 6-6-6-6" />
              </svg>
            </button>
          </>
        )}
      </section>
    );
  }

  return (
    <section className="relative h-[460px] overflow-hidden bg-gradient-to-br from-charcoal via-ink to-black md:h-[584px]" aria-roledescription="carousel">
      {s.image && (
        <Img key={s.id} src={s.image} alt={l(s.title)} priority sizes="100vw" className="absolute inset-0 size-full animate-fade-in object-cover [filter:saturate(0.6)_brightness(0.85)]" />
      )}
      <div className="absolute inset-0 bg-linear-to-b from-black/15 via-black/25 to-black/90" aria-hidden />
      <div className="container-x relative flex h-full items-end pb-8 md:pb-[33px]">
        <div className="flex w-full flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="flex max-w-[560px] flex-col gap-3 text-white">
            <h1 className="text-[28px] leading-[40px] font-bold sm:text-[34px] sm:leading-[46px] md:text-h1 md:leading-h1">{l(s.title)}</h1>
            <p className="text-lead">{l(s.subtitle)}</p>
          </div>

          <div className="flex items-center gap-4 text-white md:absolute md:bottom-[33px] md:left-1/2 md:-translate-x-1/2">
            <button
              onClick={() => go(-1)}
              disabled={total < 2}
              aria-label={d.home.prevSlide}
              className="flex size-11 items-center justify-center rounded-full border border-white/80 transition-colors hover:bg-white hover:text-ink disabled:opacity-50 disabled:hover:bg-transparent disabled:hover:text-white"
            >
              <svg viewBox="0 0 24 24" className="size-5 rtl:rotate-180" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m15 18-6-6 6-6" />
              </svg>
            </button>
            <span dir="ltr" className="latin text-xs font-medium tabular-nums">
              {String(index + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
            </span>
            <button
              onClick={() => go(1)}
              disabled={total < 2}
              aria-label={d.home.nextSlide}
              className="flex size-11 items-center justify-center rounded-full border border-white/80 transition-colors hover:bg-white hover:text-ink disabled:opacity-50 disabled:hover:bg-transparent disabled:hover:text-white"
            >
              <svg viewBox="0 0 24 24" className="size-5 rtl:rotate-180" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m9 18 6-6-6-6" />
              </svg>
            </button>
          </div>

          <ButtonLink to={s.cta.href} className="self-start md:self-auto">
            {l(s.cta.label)}
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}

function SearchSection() {
  const { d } = useI18n();
  const navigate = useNavigate();
  const { data: brands } = useAsync(getBrands, []);
  const [brand, setBrand] = useState('');
  const { data: brandCars } = useAsync(() => getBrandCars(brand), [brand]);
  const [fuel, setFuel] = useState<FuelType | ''>('');
  const [category, setCategory] = useState<CarCategory | ''>('');
  const [model, setModel] = useState('');

  const models = useMemo(() => brandCars ?? [], [brandCars]);

  const submit = () => {
    // A specific model is one car: open its page directly.
    if (model) {
      navigate(routes.car(model));
      return;
    }
    const p = new URLSearchParams();
    if (brand) p.set('brand', brand);
    if (fuel) p.set('fuel', fuel);
    if (category) p.set('category', category);
    navigate(`${routes.cars}${p.toString() ? `?${p}` : ''}`);
  };

  return (
    <section className="bg-neutral py-[39px]">
      <div className="container-x flex flex-col gap-5">
        <h2 className="text-[28px] leading-[40px] font-bold md:text-h2 md:leading-h2">{d.home.searchTitle}</h2>
        <form
          className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2 lg:grid-cols-[repeat(4,minmax(0,1fr))_124px]"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <SelectField
            label={d.home.brand}
            value={brand}
            onChange={(e) => {
              setBrand(e.target.value);
              setModel('');
            }}
            options={[{ value: '', label: d.home.allBrands }, ...(brands ?? []).map((b) => ({ value: b.slug, label: b.name }))]}
          />
          <SelectField
            label={d.home.type}
            value={fuel}
            onChange={(e) => setFuel(e.target.value as FuelType | '')}
            options={[
              { value: '', label: d.home.allTypes },
              ...(Object.keys(d.enums.fuel) as FuelType[]).map((k) => ({ value: k, label: d.enums.fuel[k] })),
            ]}
          />
          <SelectField
            label={d.home.category}
            value={category}
            onChange={(e) => setCategory(e.target.value as CarCategory | '')}
            options={[
              { value: '', label: d.home.allCategories },
              ...(Object.keys(d.enums.category) as CarCategory[]).map((k) => ({ value: k, label: d.enums.category[k] })),
            ]}
          />
          <SelectField
            label={d.home.model}
            value={model}
            onChange={(e) => setModel(e.target.value)}
            disabled={!brand}
            options={[{ value: '', label: d.home.allModels }, ...models.map((c) => ({ value: c.slug, label: `${c.brand.name} ${c.model}` }))]}
          />
          <Button type="submit" className="h-12 w-full sm:col-span-2 lg:col-span-1">
            {d.home.search}
          </Button>
        </form>
      </div>
    </section>
  );
}

/** Smallest number of cards in one marquee loop, so short brand lists still fill wide screens */
const MARQUEE_MIN_ITEMS = 10;

function BrandsSection() {
  const { d } = useI18n();
  const { data: brands, loading } = useAsync(getBrands, []);
  const withLogos = useMemo(() => (brands ?? []).filter((b) => b.logo), [brands]);
  if (!loading && withLogos.length === 0) return null;

  // One loop = the brands repeated until it is wide enough; the track holds two loops and slides by exactly one.
  const loop = withLogos.length
    ? Array.from({ length: Math.ceil(MARQUEE_MIN_ITEMS / withLogos.length) }, () => withLogos).flat()
    : [];
  const duration = `${Math.max(25, loop.length * 3)}s`;

  return (
    <section className="flex flex-col gap-[21px] pt-[35px]">
      <h2 className="container-x text-h3 font-semibold">{d.home.browseByBrand}</h2>
      {loading ? (
        <div className="container-x">
          <BrandsSkeleton />
        </div>
      ) : (
        <div className="marquee mx-auto w-full max-w-[1440px]">
          <ul className="marquee-track" style={{ '--marquee-duration': duration } as CSSProperties}>
            {[...loop, ...loop].map((b, i) => {
              const isClone = i >= withLogos.length;
              return (
                <li key={`${b.id}-${i}`} className="shrink-0 pe-3" aria-hidden={isClone || undefined} data-clone={isClone || undefined}>
                  <Link
                    to={`${routes.cars}?brand=${b.slug}`}
                    tabIndex={isClone ? -1 : undefined}
                    className="flex h-[88px] w-[136px] flex-col items-center justify-center gap-1 rounded-[8px] border border-neutral bg-white transition-colors hover:border-silver md:h-[101px] md:w-[176px]"
                  >
                    <Img src={b.logo} alt={b.name} className="h-[44px] w-20 object-contain md:h-[54px] md:w-24" />
                    <span className="latin line-clamp-1 px-2 text-xs md:text-sm">{b.name}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}

function FeaturedSection() {
  const { d } = useI18n();
  const { data: cars, loading, error, reload } = useAsync(getFeaturedCars, []);
  return (
    <section className="container-x flex flex-col gap-[26px] pt-[76px] pb-[46px]">
      <div className="flex items-end justify-between gap-8">
        <h2 className="text-[28px] leading-[40px] font-bold sm:text-[34px] sm:leading-[46px] md:text-h1 md:leading-h1">{d.home.featuredTitle}</h2>
        <ArrowLink to={routes.cars} className="mb-[5px] shrink-0">
          {d.common.viewAllCars}
        </ArrowLink>
      </div>
      {loading ? (
        <CarGridSkeleton count={3} />
      ) : error ? (
        <ErrorState onRetry={reload} />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-[43px]">
          {/* Full rows only on the 3-column desktop grid (3 or 6 cards) */}
          {cars?.slice(0, cars.length >= 6 ? 6 : 3).map((c) => (
            <CarCard key={c.id} car={c} />
          ))}
        </div>
      )}
    </section>
  );
}

function CustomRequestBanner() {
  const { d } = useI18n();
  return (
    <section className="relative overflow-hidden bg-charcoal">
      <div className="absolute inset-y-0 end-0 w-full md:w-[60%]" aria-hidden>
        {/* Same crop as Figma: close-up of the headlight and front grille, desaturated */}
        <div
          className="size-full [filter:saturate(0.05)_brightness(0.83)_contrast(1.03)]"
          style={{
            backgroundImage: `url(${import.meta.env.BASE_URL}images/cars/jetour-dashing-hero.webp)`,
            backgroundSize: '306.7% 397.5%',
            backgroundPosition: '47.5% 58.1%',
          }}
        />
        <div className="absolute inset-0 bg-linear-to-r from-charcoal/10 via-charcoal/30 to-charcoal md:via-transparent ltr:bg-linear-to-l" />
      </div>
      <div className="container-x relative flex min-h-[330px] items-center">
        <div className="flex max-w-[458px] flex-col items-start gap-6 py-12">
          <h2 className="text-[28px] leading-[40px] font-bold sm:text-[34px] sm:leading-[46px] whitespace-pre-line text-white md:text-h1 md:leading-h1">{d.home.customTitle}</h2>
          <ButtonLink to={routes.customRequest}>{d.home.customCta}</ButtonLink>
        </div>
      </div>
    </section>
  );
}

function BudgetSection() {
  const { d } = useI18n();
  const { money } = useCarText();
  const { data, loading } = useAsync(getFeaturedCars, []);
  const rows = [...(data ?? [])].sort((a, b) => a.monthly - b.monthly);
  return (
    <section className="container-x flex flex-col gap-[22px] pt-[38px] pb-[50px]">
      <div className="flex items-end justify-between gap-6">
        <h2 className="text-[28px] leading-[40px] font-bold md:text-h2 md:leading-h2">{d.home.budgetTitle}</h2>
        <ArrowLink to={routes.cars} className="shrink-0">
          {d.common.viewAllCars}
        </ArrowLink>
      </div>
      {loading ? <TableRowsSkeleton /> : (
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse text-start">
          <thead>
            <tr className="bg-neutral">
              <th className="px-4 py-3 text-start text-base font-semibold">{d.home.car}</th>
              <th className="w-[208px] px-4 py-3 text-start text-sm font-normal text-graphite">{d.common.monthly}</th>
              <th className="w-[208px] px-4 py-3 text-start text-sm font-normal text-graphite">{d.common.cashPrice}</th>
              <th className="w-[132px] px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.id} className="border-b border-neutral transition-colors hover:bg-neutral/40">
                <td className="px-4 py-3">
                  <Link to={routes.car(c.slug)} className="flex items-center gap-[15px]">
                    <Img src={c.image} alt={c.model} sizes="120px" className="h-[68px] w-[88px] shrink-0 rounded-[6px] bg-[#ececec] object-cover object-[center_58%]" />
                    <span className="flex flex-col gap-[3px]">
                      <span className="latin text-base font-semibold">{c.model}</span>
                      <span className="latin text-xs font-medium text-graphite">
                        {c.brand.name} · {c.year}
                      </span>
                    </span>
                  </Link>
                </td>
                <td className="px-4 py-3 text-base font-semibold">{money(c.monthly)}</td>
                <td className="px-4 py-3 text-base font-semibold">{money(c.price)}</td>
                <td className="px-4 py-3 text-end whitespace-nowrap">
                  <ArrowLink to={routes.calculatorFor(c.slug)} tone="brand">
                    {d.common.requestThisCar}
                  </ArrowLink>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      )}
    </section>
  );
}

function OwnershipTools() {
  const { d } = useI18n();
  const tools = [
    { label: d.home.tools[0], to: routes.article('car-finance-guide-saudi') },
    { label: d.home.tools[1], to: routes.calculator },
    { label: d.home.tools[2], to: routes.compare },
  ];
  return (
    <section className="bg-charcoal py-16">
      <div className="container-x grid gap-10 lg:grid-cols-[424px_minmax(0,648px)] lg:justify-between lg:gap-20">
        <h2 className="text-[28px] leading-[40px] font-bold sm:text-[34px] sm:leading-[46px] whitespace-pre-line text-white md:text-h1 md:leading-h1">{d.home.ownershipTitle}</h2>
        <ul className="border-t border-graphite">
          {tools.map((t, i) => (
            <li key={t.label} className="border-b border-graphite">
              <Link to={t.to} className="group flex items-center gap-[22px] py-[17px] text-white">
                <span className="latin text-xs font-medium text-tint">{String(i + 1).padStart(2, '0')}</span>
                <span className="flex-1 text-base font-semibold transition-colors group-hover:text-tint">{t.label}</span>
                <Arrow className="text-2xl transition-transform group-hover:-translate-x-1 ltr:group-hover:translate-x-1" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function JourneySection() {
  const { d } = useI18n();
  return (
    <section className="container-x flex flex-col gap-[26px] pt-[62px] pb-[66px]">
      <h2 className="text-[28px] leading-[40px] font-bold md:text-h2 md:leading-h2">{d.home.journeyTitle}</h2>
      <ol className="grid grid-cols-2 gap-6 md:grid-cols-4">
        {d.home.journey.map((step, i) => (
          <li key={step} className="flex flex-col gap-2.5">
            <span className="h-px bg-silver" />
            <span className="latin text-sm text-brand-dark">{String(i + 1).padStart(2, '0')}</span>
            <span className="text-base font-semibold">{step}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

export default function Home() {
  return (
    <div className={cn('flex flex-col')}>
      <HeroCarousel />
      <SearchSection />
      <BrandsSection />
      <FeaturedSection />
      <CustomRequestBanner />
      <BudgetSection />
      <OwnershipTools />
      <JourneySection />
    </div>
  );
}
