import { Link } from 'react-router-dom';
import { useI18n } from '@/i18n/I18nProvider';
import { useAsync } from '@/hooks/useAsync';
import { getSettings } from '@/services/content';
import { routes } from '@/routes';
import { Logo } from './Header';

export default function Footer() {
  const { d, fmt, l } = useI18n();
  const { data: s } = useAsync(getSettings, []);

  const groups = [
    {
      title: d.footer.explore,
      links: [
        { to: routes.home, label: d.nav.home },
        { to: routes.cars, label: d.nav.cars },
        { to: routes.offers, label: d.nav.offers },
        { to: routes.blog, label: d.nav.blog },
      ],
    },
    {
      title: d.footer.own,
      links: [
        { to: routes.article('car-finance-guide-saudi'), label: d.footer.carFinance },
        { to: routes.calculator, label: d.footer.financeCalculator },
        { to: routes.compare, label: d.footer.carCompare },
        { to: routes.cars, label: d.footer.cash },
        { to: routes.customRequest, label: d.footer.custom },
      ],
    },
  ];

  return (
    <footer className="bg-neutral">
      <div className="container-x flex flex-col gap-[27px] py-[33px]">
        <div className="grid grid-cols-2 gap-x-6 gap-y-8 md:grid-cols-[225px_repeat(3,minmax(0,270px))] md:justify-between md:gap-[39px]">
          <div className="col-span-2 md:col-span-1">
            <Logo className="h-[52px]" />
          </div>
          {groups.map((g) => (
            <div key={g.title} className="flex flex-col items-start gap-[9px]">
              <h3 className="text-base font-semibold text-ink">{g.title}</h3>
              {g.links.map((lnk) => (
                <Link key={lnk.label} to={lnk.to} className="text-sm text-graphite hover:text-ink">
                  {lnk.label}
                </Link>
              ))}
            </div>
          ))}
          <div className="flex flex-col items-start gap-[9px]">
            <h3 className="text-base font-semibold text-ink">{d.footer.contact}</h3>
            <Link to={routes.contact} className="text-sm text-graphite hover:text-ink">
              {d.nav.contact}
            </Link>
            <Link to={routes.about} className="text-sm text-graphite hover:text-ink">
              {d.nav.about}
            </Link>
            {s && (
              <>
                <a href={`tel:${s.phone.replace(/\s/g, '')}`} dir="ltr" className="latin text-sm text-graphite hover:text-ink">
                  {s.phone}
                </a>
                <a href={`mailto:${s.email}`} className="latin text-sm text-graphite hover:text-ink">
                  {s.email}
                </a>
                <span className="text-sm text-graphite">{l(s.addressLine)}</span>
              </>
            )}
          </div>
        </div>

        <div className="h-px bg-silver" />

        <div className="flex flex-col-reverse items-start justify-between gap-3 text-xs font-medium text-graphite sm:flex-row sm:items-center">
          <p>{fmt(d.footer.rights, { year: new Date().getFullYear() })}</p>
          <p className="flex gap-3">
            <Link to={routes.contact} className="hover:text-ink">
              {d.footer.privacy}
            </Link>
            <span aria-hidden>/</span>
            <Link to={routes.contact} className="hover:text-ink">
              {d.footer.terms}
            </Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
