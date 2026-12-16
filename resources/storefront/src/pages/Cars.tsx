import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useI18n } from '@/i18n/I18nProvider';
import { useAsync } from '@/hooks/useAsync';
import { getBrands, getCars, getFeaturedCars } from '@/services/cars';
import CarCard from '@/components/cars/CarCard';
import FeaturedCarBanner from '@/components/cars/FeaturedCarBanner';
import { ArrowLink, Breadcrumb, Button, ButtonLink, Chevron, ErrorState, SelectField } from '@/components/ui';
import { CarGridSkeleton } from '@/components/ui/Skeleton';
import { cn } from '@/lib/format';
import { routes } from '@/routes';
import type { CarCategory, CarFilters, FuelType } from '@/types';

const TABS: ('' | CarCategory)[] = ['', 'suv', 'sedan', 'sport', 'luxury', 'electric'];
const SORTS = ['newest', 'price_asc', 'price_desc', 'monthly_asc'] as const;
const PER_PAGE = 6;

export default function Cars() {
  const { d, fmt } = useI18n();
  const [params, setParams] = useSearchParams();
  const [showFilters, setShowFilters] = useState(false);

  const filters: CarFilters = {
    q: params.get('q') ?? '',
    brand: params.get('brand') ?? '',
    category: (params.get('category') as CarCategory) ?? '',
    fuel: (params.get('fuel') as FuelType) ?? '',
    model: params.get('model') ?? '',
    sort: (params.get('sort') as CarFilters['sort']) ?? 'newest',
    page: Number(params.get('page') ?? 1),
    perPage: PER_PAGE,
  };
  const [query, setQuery] = useState(filters.q ?? '');

  const key = params.toString();
  const { data, loading, error, reload } = useAsync(() => getCars(filters), [key]);
  const { data: brands } = useAsync(getBrands, []);
  const { data: featured } = useAsync(getFeaturedCars, []);

  // Banner = first featured car that is not already in the first row of results
  const bannerCar = useMemo(() => {
    const firstRow = new Set((data?.data ?? []).slice(0, 3).map((c) => c.slug));
    return (featured ?? []).find((c) => !firstRow.has(c.slug));
  }, [featured, data]);

  // Debounced search
  useEffect(() => {
    const t = setTimeout(() => {
      if ((params.get('q') ?? '') !== query) update({ q: query });
    }, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  function update(patch: Record<string, string | number | undefined>, resetPage = true) {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => (v === '' || v === undefined ? next.delete(k) : next.set(k, String(v))));
    if (resetPage && !('page' in patch)) next.delete('page');
    setParams(next, { replace: true });
  }

  const hasFilters = !!(filters.brand || filters.fuel || filters.model || filters.q);
  const cars = data?.data ?? [];
  const meta = data?.meta;

  return (
    <div>
      {/* Header */}
      <section className="container-x flex flex-col gap-6 pt-10 md:pt-[52px]">
        <Breadcrumb items={[{ label: d.common.home, to: routes.home }, { label: d.cars.breadcrumb }]} />
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <h1 className="text-[36px] leading-[48px] font-black sm:text-[44px] sm:leading-[56px] md:text-display md:leading-display">{d.cars.title}</h1>
          <p className="max-w-[400px] text-lead whitespace-pre-line text-ink/80 md:mb-3">{d.cars.intro}</p>
        </div>

        {/* Search + filters */}
        <div className="flex gap-3">
          <label className="relative flex h-12 flex-1 items-center rounded-[6px] bg-neutral px-4">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" className="shrink-0 text-ink" aria-hidden>
              <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
              <path d="M20 20l-3.5-3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={d.cars.searchPlaceholder}
              className="h-full flex-1 bg-transparent px-3 text-sm outline-none placeholder:text-graphite"
            />
          </label>
          <button
            onClick={() => setShowFilters((s) => !s)}
            className={cn(
              'flex h-12 items-center gap-2 rounded-[6px] border px-4 text-base font-semibold transition-colors',
              showFilters || hasFilters ? 'border-ink bg-ink text-white' : 'border-silver bg-white hover:border-graphite',
            )}
            aria-expanded={showFilters}
          >
            {d.cars.filters}
            <Chevron up={showFilters} />
          </button>
        </div>

        {showFilters && (
          <div className="grid animate-fade-in gap-3 rounded-[8px] border border-neutral p-4 sm:grid-cols-3">
            <SelectField
              label={d.cars.brand}
              value={filters.brand}
              onChange={(e) => update({ brand: e.target.value, model: '' })}
              options={[{ value: '', label: d.home.allBrands }, ...(brands ?? []).map((b) => ({ value: b.slug, label: b.name }))]}
            />
            <SelectField
              label={d.cars.fuel}
              value={filters.fuel}
              onChange={(e) => update({ fuel: e.target.value })}
              options={[
                { value: '', label: d.cars.allFuel },
                ...(Object.keys(d.enums.fuel) as FuelType[]).map((k) => ({ value: k, label: d.enums.fuel[k] })),
              ]}
            />
            <div className="flex items-end">
              <Button
                variant="outline"
                className="h-12 w-full"
                onClick={() => {
                  setQuery('');
                  setParams(new URLSearchParams(filters.category ? { category: filters.category } : {}), { replace: true });
                }}
              >
                {d.common.clearFilters}
              </Button>
            </div>
          </div>
        )}

        {/* Category tabs */}
        <div className="no-scrollbar flex gap-8 overflow-x-auto overflow-y-hidden border-b border-silver">
          {TABS.map((tab) => {
            const active = (filters.category ?? '') === tab;
            return (
              <button
                key={tab || 'all'}
                onClick={() => update({ category: tab })}
                className={cn(
                  '-mb-px shrink-0 border-b-2 pb-3 text-base transition-colors',
                  active ? 'border-brand font-semibold text-brand-dark' : 'border-transparent text-graphite hover:text-ink',
                )}
              >
                {tab ? d.enums.category[tab] : d.cars.all}
              </button>
            );
          })}
        </div>
      </section>

      {/* Results */}
      <section className="container-x flex flex-col gap-6 pt-8 pb-12">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <h2 className="flex items-baseline gap-3 text-xl font-bold whitespace-nowrap md:text-h3">
            {d.cars.available}
            {meta && <span className="text-sm font-normal text-graphite">{fmt(d.cars.count, { n: meta.total })}</span>}
          </h2>
          <label className="relative flex shrink-0 items-center gap-1 text-sm whitespace-nowrap">
            <span>{d.cars.sortBy}</span>
            <select
              value={filters.sort}
              onChange={(e) => update({ sort: e.target.value })}
              className="cursor-pointer appearance-none bg-transparent pe-5 font-semibold outline-none [field-sizing:content]"
            >
              {SORTS.map((s) => (
                <option key={s} value={s}>
                  {d.cars.sort[s]}
                </option>
              ))}
            </select>
            <Chevron className="pointer-events-none absolute end-0" />
          </label>
        </div>

        {loading ? (
          <CarGridSkeleton count={PER_PAGE} />
        ) : error ? (
          <ErrorState onRetry={reload} />
        ) : cars.length === 0 ? (
          <div className="flex flex-col items-center gap-4 py-16 text-graphite">
            <p>{d.common.noResults}</p>
            <Button variant="outline" size="sm" onClick={() => setParams(new URLSearchParams(), { replace: true })}>
              {d.common.clearFilters}
            </Button>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {cars.slice(0, 3).map((c) => (
              <CarCard key={c.id} car={c} />
            ))}
            {bannerCar && filters.page === 1 && !hasFilters && (
              <div className="sm:col-span-2 lg:col-span-3">
                <FeaturedCarBanner car={bannerCar} />
              </div>
            )}
            {cars.slice(3).map((c) => (
              <CarCard key={c.id} car={c} />
            ))}
          </div>
        )}

        {meta && meta.last_page > 1 && <Pagination page={meta.current_page} last={meta.last_page} onChange={(p) => update({ page: p }, false)} />}
      </section>

      {/* Didn't find it? */}
      <section className="bg-neutral">
        <div className="container-x flex flex-col gap-6 py-10 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-col gap-1">
            <h2 className="text-h3 font-bold md:text-[28px] md:leading-[40px]">{d.cars.notFoundTitle}</h2>
            <p className="text-sm text-graphite">{d.cars.notFoundText}</p>
          </div>
          <div className="flex items-center gap-6">
            <ArrowLink to={routes.contact}>{d.common.contactUs}</ArrowLink>
            <ButtonLink to={routes.customRequest} variant="outline" size="lg" className="min-w-[190px] border-ink">
              {d.common.requestCar}
            </ButtonLink>
          </div>
        </div>
      </section>
    </div>
  );
}

function Pagination({ page, last, onChange }: { page: number; last: number; onChange: (p: number) => void }) {
  const { d } = useI18n();
  const pages = useMemo(() => {
    const set = new Set([1, 2, 3, last, page - 1, page, page + 1].filter((p) => p >= 1 && p <= last));
    return [...set].sort((a, b) => a - b);
  }, [page, last]);

  const go = (p: number) => {
    onChange(p);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <nav className="latin flex items-center justify-center gap-2 pt-4 text-sm" aria-label="pagination">
      <button disabled={page === 1} onClick={() => go(page - 1)} className="flex size-9 items-center justify-center disabled:opacity-30" aria-label={d.cars.prev}>
        <Chevron className="-rotate-90 ltr:rotate-90" />
      </button>
      {pages.map((p, i) => (
        <span key={p} className="flex items-center gap-2">
          {i > 0 && p - pages[i - 1] > 1 && <span className="text-graphite">…</span>}
          <button
            onClick={() => go(p)}
            className={cn('flex size-9 items-center justify-center rounded-[6px]', p === page ? 'bg-ink text-white' : 'text-graphite hover:text-ink')}
            aria-current={p === page ? 'page' : undefined}
          >
            {p}
          </button>
        </span>
      ))}
      <button disabled={page === last} onClick={() => go(page + 1)} className="flex size-9 items-center justify-center disabled:opacity-30" aria-label={d.cars.next}>
        <Chevron className="rotate-90 ltr:-rotate-90" />
      </button>
    </nav>
  );
}
