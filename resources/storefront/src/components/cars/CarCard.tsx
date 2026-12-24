import { Link } from 'react-router-dom';
import type { Car } from '@/types';
import { useI18n } from '@/i18n/I18nProvider';
import { ArrowLink, Img } from '@/components/ui';
import { cn, formatNumber } from '@/lib/format';
import { routes } from '@/routes';

export function useCarText() {
  const { d, fmt } = useI18n();
  return {
    specsLine: (c: Car) =>
      [d.enums.fuel[c.fuel], fmt(d.common.seats, { n: c.seats }), d.enums.transmission[c.transmission]].join('   ·   '),
    money: (n: number) => `${formatNumber(n)} ${d.currency}`,
  };
}

/** Fallback thumbnail when a car has no photo yet */
const CAR_THUMBNAIL = `${import.meta.env.BASE_URL}images/cars/car-thumbnail.webp`;

export default function CarCard({ car, className }: { car: Car; className?: string }) {
  const { d, l } = useI18n();
  const { specsLine, money } = useCarText();

  return (
    <article
      className={cn(
        'group flex flex-col overflow-hidden rounded-[10px] border border-silver bg-white transition-shadow duration-300 hover:shadow-[0_12px_32px_-18px_rgba(0,0,0,0.35)]',
        className,
      )}
    >
      <Link to={routes.car(car.slug)} className="flex h-[204px] items-center justify-center overflow-hidden bg-[#ececec]">
        <Img
          src={car.image || CAR_THUMBNAIL}
          alt={`${car.brand.name} ${car.model}`}
          sizes="(min-width: 1024px) 380px, (min-width: 640px) 50vw, 100vw"
          className="size-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
        />
      </Link>

      <div className="flex flex-1 flex-col gap-2.5 px-[18px] pt-4 pb-[13px]">
        <div className="flex flex-col gap-[5px]">
          <div className="flex items-center justify-between gap-1.5 text-xs font-medium text-graphite">
            <span>{l(car.categoryLabel)}</span>
            <span className="latin">
              {car.brand.name} · {car.year}
            </span>
          </div>
          <h3 className="latin text-h3 leading-[29px] font-semibold">
            <Link to={routes.car(car.slug)} className="hover:text-brand-dark">
              {car.model}
            </Link>
          </h3>
          <p className="text-xs font-medium whitespace-pre text-graphite">{specsLine(car)}</p>
        </div>

        <div className="my-1 h-px bg-neutral" />

        <div className="flex items-end justify-between gap-3">
          <div className="flex flex-col gap-[3px]">
            <span className="text-xs font-medium text-graphite">{d.common.cashPrice}</span>
            <span className="text-base font-semibold">{money(car.price)}</span>
          </div>
          <div className="flex flex-col gap-[3px] text-end">
            <span className="text-xs font-medium text-graphite">{d.common.monthly}</span>
            <span className="text-base font-semibold">{money(car.monthly)}</span>
          </div>
        </div>

        <div className="mt-auto flex items-center justify-between gap-3 pt-2">
          <ArrowLink to={routes.calculatorFor(car.slug)} tone="brand">
            {d.common.requestThisCar}
          </ArrowLink>
          <ArrowLink to={routes.compareWith(car.slug)} tone="muted">
            {d.common.compare}
          </ArrowLink>
        </div>
      </div>
    </article>
  );
}
