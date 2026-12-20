import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useI18n } from '@/i18n/I18nProvider';
import { ButtonLink } from '@/components/ui';
import { cn } from '@/lib/format';
import { routes } from '@/routes';

export function Logo({ className }: { className?: string }) {
  const { d } = useI18n();
  return (
    <Link to={routes.home} aria-label={d.brandName} className="shrink-0">
      <img src={`${import.meta.env.BASE_URL}images/brand/logo-horizontal.webp`} alt={d.brandName} className={cn('h-[46px] w-auto', className)} />
    </Link>
  );
}

export default function Header() {
  const { d, toggleLang } = useI18n();
  const [open, setOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
  }, [open]);

  const links = [
    { to: routes.home, label: d.nav.home, end: true },
    { to: routes.cars, label: d.nav.cars },
    { to: routes.offers, label: d.nav.offers },
    { to: routes.calculator, label: d.nav.calculator },
    { to: routes.compare, label: d.nav.compare },
    { to: routes.about, label: d.nav.about },
    { to: routes.contact, label: d.nav.contact },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-neutral bg-white">
      <div className="container-x flex h-[72px] items-center gap-8">
        <Logo />

        <nav className="hidden flex-1 items-center justify-center gap-[29px] lg:flex" aria-label="main">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              className={({ isActive }) =>
                cn(
                  'border-b-2 px-0.5 py-2.5 text-sm transition-colors',
                  isActive ? 'border-brand text-brand-dark' : 'border-transparent text-ink hover:text-brand-dark',
                )
              }
            >
              {l.label}
            </NavLink>
          ))}
        </nav>

        <div className="ms-auto flex items-center gap-[19px] lg:ms-0">
          <button onClick={toggleLang} className="latin px-1 text-sm text-ink hover:text-brand-dark" aria-label="Switch language">
            <span className="font-[Alexandria]">{d.nav.switchLang}</span>
          </button>
          <ButtonLink to={routes.customRequest} className="hidden w-[130px] sm:inline-flex">
            {d.common.requestCar}
          </ButtonLink>
          <button
            className="flex size-10 items-center justify-center rounded-[6px] border border-silver lg:hidden"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-label={d.nav.menu}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
              {open ? (
                <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              ) : (
                <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {open && (
        <div className="fixed inset-x-0 top-[73px] bottom-0 z-40 overflow-y-auto bg-white lg:hidden">
          <nav className="container-x flex flex-col py-4" aria-label="mobile">
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.end}
                className={({ isActive }) =>
                  cn('border-b border-neutral py-4 text-base', isActive ? 'font-semibold text-brand-dark' : 'text-ink')
                }
              >
                {l.label}
              </NavLink>
            ))}
            <NavLink to={routes.blog} className="border-b border-neutral py-4 text-base text-ink">
              {d.nav.blog}
            </NavLink>
            <ButtonLink to={routes.customRequest} size="lg" className="mt-6 w-full">
              {d.common.requestCar}
            </ButtonLink>
          </nav>
        </div>
      )}
    </header>
  );
}
