import { Fragment, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useI18n } from '@/i18n/I18nProvider';
import { useAsync } from '@/hooks/useAsync';
import { getCar } from '@/services/cars';
import { Arrow, ArrowLink, Badge, ButtonLink, Img } from '@/components/ui';
import { Skeleton } from '@/components/ui/Skeleton';
import { CarPicker } from '@/components/steps/shared';
import { cn, formatNumber } from '@/lib/format';
import { routes } from '@/routes';
import type { Car } from '@/types';

type Cell = { text: string; latin?: boolean; badge?: string };
type Row = { label: string; a: Cell; b: Cell };

/** Loads a compare slot; an empty slot stays empty (the page opens with nothing selected unless ?a=&b= are given) */
const loadSlot = (slug: string) => (slug ? getCar(slug) : Promise.resolve(null));

export default function Compare() {
  const { d, fmt } = useI18n();
  const [params, setParams] = useSearchParams();
  const [diffOnly, setDiffOnly] = useState(false);

  const slugA = params.get('a') ?? '';
  const slugB = params.get('b') ?? '';
  const { data: carA, loading: loadingA } = useAsync(() => loadSlot(slugA), [slugA]);
  const { data: carB, loading: loadingB } = useAsync(() => loadSlot(slugB), [slugB]);

  const setSlot = (slot: 'a' | 'b', slug: string) => {
    const next = new URLSearchParams(params);
    if (slug) {
      next.set(slot, slug);
    } else {
      next.delete(slot);
    }
    setParams(next, { replace: true });
  };

  /* ===== Build rows and difference badges ===== */
  const lessBadge = (x: number, y: number) => (x < y ? fmt(d.compare.lessBy, { v: formatNumber(y - x) }) : undefined);
  const groups: { title: string; rows: Row[] }[] = [];
  if (carA && carB) {
    const seatsBadge = (x: number, y: number) =>
      x > y ? (x - y === 2 ? d.compare.moreSeats2 : fmt(d.compare.moreSeats, { v: x - y })) : undefined;
    groups.push(
      {
        title: d.compare.groups[0],
        rows: [
          {
            label: d.compare.rows.price,
            a: { text: formatNumber(carA.price), latin: true, badge: lessBadge(carA.price, carB.price) },
            b: { text: formatNumber(carB.price), latin: true, badge: lessBadge(carB.price, carA.price) },
          },
          {
            label: d.compare.rows.monthly,
            a: { text: formatNumber(carA.monthly), latin: true, badge: lessBadge(carA.monthly, carB.monthly) },
            b: { text: formatNumber(carB.monthly), latin: true, badge: lessBadge(carB.monthly, carA.monthly) },
          },
        ],
      },
      {
        title: d.compare.groups[1],
        rows: [
          { label: d.compare.rows.engine, a: { text: carA.engine, latin: true }, b: { text: carB.engine, latin: true } },
          {
            label: d.compare.rows.power,
            a: {
              text: `${carA.horsepower} HP`,
              latin: true,
              badge: carA.horsepower > carB.horsepower ? fmt(d.compare.moreHp, { v: carA.horsepower - carB.horsepower }) : undefined,
            },
            b: {
              text: `${carB.horsepower} HP`,
              latin: true,
              badge: carB.horsepower > carA.horsepower ? fmt(d.compare.moreHp, { v: carB.horsepower - carA.horsepower }) : undefined,
            },
          },
        ],
      },
      {
        title: d.compare.groups[2],
        rows: [
          { label: d.compare.rows.category, a: { text: d.enums.category[carA.category] }, b: { text: d.enums.category[carB.category] } },
          {
            label: d.compare.rows.seats,
            a: { text: fmt(d.common.seats, { n: carA.seats }), badge: seatsBadge(carA.seats, carB.seats) },
            b: { text: fmt(d.common.seats, { n: carB.seats }), badge: seatsBadge(carB.seats, carA.seats) },
          },
          { label: d.compare.rows.fuel, a: { text: d.enums.fuel[carA.fuel] }, b: { text: d.enums.fuel[carB.fuel] } },
          {
            label: d.compare.rows.transmission,
            a: { text: d.enums.transmission[carA.transmission] },
            b: { text: d.enums.transmission[carB.transmission] },
          },
        ],
      },
      {
        title: d.compare.groups[3],
        rows: [
          { label: d.compare.rows.brand, a: { text: carA.brand.name, latin: true }, b: { text: carB.brand.name, latin: true } },
          { label: d.compare.rows.year, a: { text: String(carA.year), latin: true }, b: { text: String(carB.year), latin: true } },
          {
            label: d.compare.rows.availability,
            a: { text: d.enums.availability[carA.availability] },
            b: { text: d.enums.availability[carB.availability] },
          },
        ],
      },
    );
  }

  const visibleGroups = groups
    .map((g) => ({ ...g, rows: diffOnly ? g.rows.filter((r) => r.a.text !== r.b.text) : g.rows }))
    .filter((g) => g.rows.length > 0);

  return (
    <div>
      {/* Selected cars */}
      <section className="bg-neutral">
        <div className="container-x flex flex-col gap-8 py-8">
          <div className="grid gap-6 md:grid-cols-2">
            <CarSlot car={carA ?? undefined} loading={(!!slugA && loadingA)} exclude={slugB} onChange={(s) => setSlot('a', s)} />
            <CarSlot car={carB ?? undefined} loading={(!!slugB && loadingB)} exclude={slugA} onChange={(s) => setSlot('b', s)} />
          </div>
          <p className="text-center text-xs text-graphite">{d.compare.disclaimer}</p>
        </div>
      </section>

      {/* Detailed table */}
      <section className="container-x flex flex-col gap-6 py-12">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <h1 className="text-[28px] leading-[40px] font-bold sm:text-[34px] sm:leading-[46px] md:text-h1 md:leading-h1">{d.compare.title}</h1>
          <p className="flex items-center gap-2 text-sm text-graphite">
            <Badge>{d.compare.advantage}</Badge>
            {d.compare.advantageHint}
          </p>
          <div className="inline-flex self-start rounded-[8px] bg-neutral p-1 lg:self-auto">
            {[false, true].map((v) => (
              <button
                key={String(v)}
                onClick={() => setDiffOnly(v)}
                className={cn(
                  'rounded-[6px] px-4 py-2 text-sm transition-colors',
                  diffOnly === v ? 'bg-white font-semibold text-ink shadow-sm' : 'text-graphite hover:text-ink',
                )}
              >
                {v ? d.compare.diffOnly : d.compare.allSpecs}
              </button>
            ))}
          </div>
        </div>

        {(!carA || !carB) && ((!!slugA && loadingA) || (!!slugB && loadingB)) ? (
          <Skeleton className="h-80 rounded-[8px]" />
        ) : !carA || !carB ? (
          <p className="rounded-[8px] bg-neutral py-12 text-center text-graphite">{d.compare.needTwo}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse">
              <thead>
                <tr className="bg-charcoal text-white">
                  <th className="w-1/3 px-[18px] py-3 text-start text-base font-semibold">{d.compare.criterion}</th>
                  <th className="latin w-1/3 px-4 py-3 text-sm font-semibold">
                    {carA.brand.name} {carA.model}
                  </th>
                  <th className="latin w-1/3 px-4 py-3 text-sm font-semibold">
                    {carB.brand.name} {carB.model}
                  </th>
                </tr>
              </thead>
              <tbody>
                {visibleGroups.map((g) => {
                  const gi = groups.findIndex((x) => x.title === g.title);
                  return (
                    <Fragment key={g.title}>
                      <tr>
                        <td colSpan={3} className="pt-4">
                          <div className="flex items-center gap-3 border-b border-silver bg-neutral px-[18px] py-3">
                            <span className="latin text-xs text-brand-dark">{String(gi + 1).padStart(2, '0')}</span>
                            <span className="text-h3 font-bold">{g.title}</span>
                          </div>
                        </td>
                      </tr>
                      {g.rows.map((r) => (
                        <tr key={r.label} className="border-b border-silver">
                          <td className="px-[18px] py-4 text-sm">{r.label}</td>
                          <ValueCell cell={r.a} />
                          <ValueCell cell={r.b} />
                        </tr>
                      ))}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
            <div className="mt-6 flex flex-col gap-1 text-xs text-graphite">
              {d.compare.notes.map((n) => (
                <p key={n}>{n}</p>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* CTA */}
      {carA && carB && (
        <section className="bg-charcoal text-white">
          <div className="container-x grid items-center gap-8 py-10 lg:grid-cols-3">
            <div>
              <h2 className="text-[28px] leading-[40px] font-bold">{d.compare.nextTitle}</h2>
              <p className="text-sm text-white/70">{d.compare.nextText}</p>
            </div>
            {[carA, carB].map((c) => (
              <div key={c.id} className="flex flex-col items-center gap-3">
                <p className="latin text-base font-semibold">{c.model}</p>
                <div className="flex items-center gap-4">
                  <ButtonLink to={routes.calculatorFor(c.slug)} size="lg">
                    {d.compare.orderNow}
                  </ButtonLink>
                  <ArrowLink to={routes.car(c.slug)} tone="light">
                    {d.compare.details}
                  </ArrowLink>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function ValueCell({ cell }: { cell: Cell }) {
  return (
    <td className="px-4 py-4 text-center">
      <div className="flex flex-col items-center gap-1">
        <span className={cn('text-base font-semibold', cell.latin && 'latin', !cell.latin && 'text-lead font-medium')}>
          {cell.latin ? <bdi dir="ltr">{cell.text}</bdi> : cell.text}
        </span>
        {cell.badge && <Badge className="rounded-[6px]">{cell.badge}</Badge>}
      </div>
    </td>
  );
}

function CarSlot({
  car,
  loading,
  exclude,
  onChange,
}: {
  car?: Car;
  loading: boolean;
  exclude: string;
  onChange: (slug: string) => void;
}) {
  const { d } = useI18n();
  const [picking, setPicking] = useState(false);

  const picker = (
    <div className="w-full max-w-[320px] text-start">
      <CarPicker
        variant="simple"
        placeholder={d.compare.chooseCar}
        exclude={exclude}
        autoOpen={picking}
        onChange={(c) => {
          onChange(c.slug);
          setPicking(false);
        }}
      />
    </div>
  );

  if (loading) {
    return (
      <div className="flex min-h-[350px] flex-col items-center gap-3 rounded-[10px] bg-white px-6 pt-8 pb-6" role="status" aria-busy="true">
        <Skeleton className="mb-4 h-[210px] w-full max-w-[424px]" />
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-7 w-48" />
      </div>
    );
  }

  if (!car) {
    return (
      <div className="flex min-h-[350px] flex-col items-center justify-center gap-4 rounded-[10px] border-2 border-dashed border-silver bg-white/60 p-6">
        <p className="text-base font-semibold text-graphite">{d.compare.addCar}</p>
        {picker}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-2 rounded-[10px] bg-white px-6 pt-8 pb-6 text-center">
      <Link to={routes.car(car.slug)} className="mb-4 flex aspect-[5/4] w-full max-w-[360px] items-center justify-center overflow-hidden rounded-[8px] bg-[#e4e4e2]">
        <Img src={car.image} alt={car.model} sizes="(min-width: 768px) 360px, 90vw" className="size-full object-cover object-[center_58%]" />
      </Link>
      <p className="latin text-sm text-graphite">
        {car.brand.name} · {car.year}
      </p>
      <h2 className="latin text-h3 font-semibold">{car.model}</h2>
      {picking ? (
        picker
      ) : (
        <div className="flex items-center gap-4 text-sm">
          <button onClick={() => setPicking(true)} className="flex items-center gap-2 hover:text-brand-dark">
            {d.compare.change}
            <Arrow />
          </button>
          <button onClick={() => onChange('')} className="text-graphite hover:text-brand-dark">
            {d.compare.remove}
          </button>
        </div>
      )}
    </div>
  );
}
