import type { Car } from '@/types';
import { useI18n } from '@/i18n/I18nProvider';
import { ArrowLink, ButtonLink, Img } from '@/components/ui';
import { formatNumber } from '@/lib/format';
import { routes } from '@/routes';

/** Dark banner featuring one car in the middle of the car grid */
export default function FeaturedCarBanner({ car }: { car: Car }) {
  const { d, l, fmt } = useI18n();
  return (
    <article className="relative grid overflow-hidden rounded-[10px] bg-linear-to-l from-charcoal via-[#2a2a2a] to-[#3b3b3b] text-white md:grid-cols-2 ltr:bg-linear-to-r">
      <div className="relative z-10 flex flex-col justify-center gap-3 p-8 md:p-11">
        <p className="latin text-xs text-white/70">
          {car.brand.name} · {car.year}
        </p>
        <h3 className="latin text-[40px] leading-[1.15] font-black md:text-display md:leading-display">{car.model}</h3>
        <p className="text-sm text-white/80">
          {[d.enums.fuel[car.fuel], fmt(d.common.seats, { n: car.seats }), d.enums.transmission[car.transmission], l(car.categoryLabel)].join('  ·  ')}
        </p>
        <div className="flex items-end gap-8">
          <div>
            <p className="text-xs text-white/70">{d.common.cashPrice}</p>
            <p className="text-h3 font-semibold">
              {formatNumber(car.price)} <span className="text-xs font-normal text-white/70">{d.currency}</span>
            </p>
          </div>
          <div>
            <p className="text-xs text-white/70">{d.common.monthly}</p>
            <p className="text-base font-semibold">
              {formatNumber(car.monthly)} <span className="text-xs font-normal text-white/70">{d.currency}</span>
            </p>
          </div>
        </div>
        <div className="mt-2 flex items-center gap-6">
          <ButtonLink to={routes.calculatorFor(car.slug)} size="lg" className="min-w-[148px]">
            {d.common.requestThisCar}
          </ButtonLink>
          <ArrowLink to={routes.compareWith(car.slug)} tone="light">
            {d.common.compare}
          </ArrowLink>
        </div>
      </div>
      <div className="flex items-center justify-center p-6 md:p-4">
        <Img src={car.image} alt={`${car.brand.name} ${car.model}`} className="max-h-[300px] w-full object-contain" />
      </div>
    </article>
  );
}
