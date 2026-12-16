import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useI18n } from '@/i18n/I18nProvider';
import { useAsync } from '@/hooks/useAsync';
import { useFinanceConfig } from '@/hooks/useFinanceConfig';
import { getCar, getFeaturedCars } from '@/services/cars';
import { calculateOnServer } from '@/services/finance';
import { registerInterest, submitFinanceLead } from '@/services/leads';
import StepsHeader, { NextStepsList, SidePanel, StepHeading, StepsWorkspace } from '@/components/steps/StepsHeader';
import { CarPicker, ContactStep, emptyContact, loadState, MoneyField, saveState, YesNo, type ContactData } from '@/components/steps/shared';
import { Button, ButtonLink, ErrorState } from '@/components/ui';
import { StepsSkeleton } from '@/components/ui/Skeleton';
import { DEFAULT_DOWN_PCT, DEFAULT_TERM, estimateFinance, TERMS } from '@/lib/finance';
import { cn, formatNumber } from '@/lib/format';
import { routes } from '@/routes';

const KEY = 'alaraba.finance-calculator';

interface State {
  step: number;
  contact: ContactData;
  carSlug: string;
  color: string;
  salary: string;
  obligations: string;
  personalLoan: boolean | null;
  mortgage: boolean | null;
  downPct: number;
  term: number;
  requestId?: string;
}
const initial: State = {
  step: 1,
  contact: emptyContact,
  carSlug: '',
  color: 'black',
  salary: '',
  obligations: '0',
  personalLoan: null,
  mortgage: null,
  downPct: DEFAULT_DOWN_PCT,
  term: DEFAULT_TERM,
};

export default function FinanceCalculator() {
  const { d, l, fmt, dir } = useI18n();
  const [params, setParams] = useSearchParams();
  const [s, setS] = useState<State>(() => loadState(KEY, initial));
  // Chosen car, or the first featured car until the visitor picks one
  const { data: car, loading, error: loadError, reload } = useAsync(
    () => (s.carSlug ? getCar(s.carSlug) : getFeaturedCars().then((list) => list[0] ?? null)),
    [s.carSlug],
  );
  const finance = useFinanceConfig();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const patch = (p: Partial<State>) => setS((prev) => ({ ...prev, ...p }));

  // Car chosen from another page (?car=slug)
  useEffect(() => {
    const slug = params.get('car');
    if (slug) {
      setS((prev) => ({ ...(prev.step === 4 ? initial : prev), carSlug: slug, step: prev.step === 4 ? 1 : prev.step }));
      params.delete('car');
      setParams(params, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    saveState(KEY, s);
  }, [s]);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [s.step]);

  // A car saved in this session that is no longer in the catalog: fall back to the default car.
  useEffect(() => {
    if (!loading && !loadError && s.carSlug && car === null) patch({ carSlug: '' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, car, s.carSlug]);

  const color = useMemo(() => car?.colors.find((c) => c.key === s.color) ?? car?.colors[0], [car, s.color]);
  const downPayment = car ? Math.round((car.price * s.downPct) / 100) : 0;
  // Instant estimate with the reference bank's rate (same formula as the server)
  const est = car ? estimateFinance(car.price, downPayment, s.term, finance.annualRate) : null;

  if (loading) return <StepsSkeleton />;
  if (loadError) return <ErrorState onRetry={reload} />;
  if (!car || !est) {
    // Saved car being replaced (effect above) → still loading; empty catalog → say so.
    return s.carSlug ? <StepsSkeleton /> : <p className="container-x py-24 text-center text-graphite">{d.common.noResults}</p>;
  }

  /* ---------- Steps ---------- */
  const goStep = (step: number) => patch({ step });

  const step1 = (
    <ContactStep
      value={s.contact}
      onChange={(contact) => patch({ contact })}
      busy={busy}
      footnote={d.calc.consentNote}
      onNext={async () => {
        setBusy(true);
        try {
          await registerInterest({ source: 'finance_calculator', full_name: s.contact.name, phone: s.contact.phone, city: s.contact.city, consent: true });
        } catch {
          /* registering interest is optional; it must not stop the user */
        } finally {
          setBusy(false);
          patch({ step: 2, carSlug: car.slug });
        }
      }}
    />
  );

  const step2 = (
    <div className="flex flex-col gap-6">
      <CarPicker value={car} onChange={(c) => patch({ carSlug: c.slug, color: c.colors[0]?.key ?? '' })} />
      {car.colors.length > 0 && (
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-3 text-base font-semibold">{d.calc.color}</legend>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
          {car.colors.map((c) => {
            const active = c.key === color?.key;
            return (
              <button
                key={c.key}
                type="button"
                onClick={() => patch({ color: c.key })}
                aria-pressed={active}
                className={cn(
                  'flex h-[72px] flex-col items-center justify-center gap-2 rounded-[6px] border text-sm transition-colors',
                  active ? 'border-silver bg-neutral text-brand-dark' : 'border-transparent hover:bg-neutral/60',
                )}
              >
                <span
                  className={cn('size-8 rounded-full border border-silver', active && 'ring-2 ring-brand ring-offset-1')}
                  style={{ background: c.hex }}
                />
                <span>
                  {l(c.name)}
                  {active && ` · ${d.calc.selected}`}
                </span>
              </button>
            );
          })}
        </div>
        <p className="text-xs text-graphite">{d.calc.colorNote}</p>
      </fieldset>
      )}
      <StepNav next={d.steps.nextFinance} prev={d.steps.prevData} onNext={() => goStep(3)} onPrev={() => goStep(1)} />
    </div>
  );

  const salaryOk = Number(s.salary) > 0;
  const loansOk = s.personalLoan !== null && s.mortgage !== null;
  const step3Valid = salaryOk && loansOk;

  const submit = async () => {
    setBusy(true);
    setError(false);
    try {
      // The server's figure is the one stored on the booking; the browser estimate is the fallback.
      const server = await calculateOnServer(car.id, s.downPct, s.term, finance.bankId);
      const res = await submitFinanceLead({
        source: 'finance_calculator',
        full_name: s.contact.name.trim(),
        phone: s.contact.phone,
        city: s.contact.city.trim(),
        consent: s.contact.consent,
        car_id: car.id,
        color: color?.key ?? '',
        monthly_salary: Number(s.salary),
        monthly_obligations: Number(s.obligations || 0),
        has_personal_loan: !!s.personalLoan,
        has_mortgage: !!s.mortgage,
        down_payment: server?.downPayment ?? downPayment,
        term_months: s.term,
        estimated_monthly: server?.monthly ?? est.monthly,
      }, { bankId: finance.bankId, colorName: l(color?.name) });
      patch({ step: 4, requestId: res.id });
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  };

  const step3 = (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <div className="grid gap-5 sm:grid-cols-2">
          <MoneyField label={d.steps.salary} value={s.salary} onChange={(v) => patch({ salary: v })} placeholder={fmt(d.steps.example, { v: '15,000' })} />
          <MoneyField label={d.steps.obligations} value={s.obligations} onChange={(v) => patch({ obligations: v })} placeholder="0" />
        </div>
        <p className="text-xs text-graphite">{d.calc.obligationsHint}</p>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <YesNo name="personal" label={d.steps.personalLoan} value={s.personalLoan} onChange={(v) => patch({ personalLoan: v })} />
        <YesNo name="mortgage" label={d.steps.mortgage} value={s.mortgage} onChange={(v) => patch({ mortgage: v })} />
      </div>

      <div className="flex flex-col gap-3">
        <p className="text-base font-semibold text-charcoal">{d.calc.downPayment}</p>
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="flex h-14 items-center gap-2 rounded-[8px] border border-graphite px-4">
            <input
              inputMode="numeric"
              aria-label={d.calc.downPayment}
              value={formatNumber(downPayment)}
              onChange={(e) => {
                const v = Number(e.target.value.replace(/\D/g, ''));
                const pct = Math.min(80, Math.max(0, Math.round((v / car.price) * 100)));
                patch({ downPct: pct });
              }}
              className="latin h-full w-full bg-transparent text-base font-semibold outline-none"
            />
            <span className="shrink-0 text-base font-semibold">{d.currency}</span>
          </div>
          <div className="flex h-14 items-center justify-center rounded-[8px] bg-neutral px-3 text-base font-semibold text-graphite">
            {fmt(d.calc.ofPrice, { p: s.downPct })}
          </div>
        </div>
        <input
          type="range"
          min={0}
          max={80}
          step={1}
          value={s.downPct}
          onChange={(e) => patch({ downPct: Number(e.target.value) })}
          aria-label={d.calc.downPayment}
          className="range-brand mt-3 w-full"
          style={{
            background: `linear-gradient(to ${dir === 'rtl' ? 'left' : 'right'}, #1e1e1e ${(s.downPct / 80) * 100}%, #b9b9b9 ${(s.downPct / 80) * 100}%)`,
          }}
        />
      </div>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-3 text-base font-semibold">{d.calc.term}</legend>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
          {TERMS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => patch({ term: t })}
              aria-pressed={s.term === t}
              className={cn(
                'h-12 rounded-[6px] border text-base font-semibold transition-colors',
                s.term === t ? 'border-charcoal bg-charcoal text-white' : 'border-silver bg-white hover:border-graphite',
              )}
            >
              <span className="latin">{t}</span> {d.common.month}
            </button>
          ))}
        </div>
      </fieldset>

      <p className="text-sm whitespace-pre-line text-graphite">{fmt(d.calc.assumption, { rate: finance.annualRate })}</p>
      {error && <p className="text-sm text-brand-dark">{d.common.error}</p>}
      <StepNav next={d.calc.submit} prev={d.steps.prevCar} onNext={submit} onPrev={() => goStep(2)} disabled={!step3Valid || busy} />
    </div>
  );

  const step4 = (
    <div className="flex flex-col gap-6">
      <div className="rounded-[8px] bg-neutral px-4 py-4 text-sm whitespace-pre-line">{d.calc.doneNote}</div>
      <div className="flex flex-col gap-3">
        <h3 className="text-h3 font-semibold">{d.steps.whatsNow}</h3>
        <NextStepsList items={d.calc.doneSteps} />
      </div>
      <div className="flex flex-col gap-4 border-t border-silver pt-5 sm:flex-row">
        <ButtonLink to={routes.contact} variant="dark" size="lg" className="flex-1 rounded-[8px]">
          {d.steps.followUp}
        </ButtonLink>
        <ButtonLink to={routes.cars} variant="outline" size="lg" className="rounded-[8px] border-silver sm:w-[216px]">
          {d.common.browseCars}
        </ButtonLink>
      </div>
    </div>
  );

  /* ---------- Side panels ---------- */
  const summaryRows = (rows: [string, number, boolean?][]) =>
    rows.map(([label, v, strong]) => (
      <div key={label} className="flex items-center justify-between gap-3">
        <span className={cn('text-sm', strong && 'text-base font-semibold')}>{label}</span>
        <span className={cn('latin text-sm', strong ? 'text-ink' : 'text-graphite')}>{formatNumber(v)}</span>
      </div>
    ));

  const sides: Record<number, ReactNode> = {
    1: (
      <SidePanel>
        <h3 className="text-h3 font-semibold">{d.calc.sideTitle}</h3>
        <p className="mt-3 text-sm text-graphite">{d.calc.sideText}</p>
        <div className="my-4 h-px bg-silver" />
        <p className="text-sm">{d.calc.sideNote}</p>
      </SidePanel>
    ),
    2: (
      <>
        <SidePanel>
          <p className="text-base font-semibold">{d.calc.carPrice}</p>
          <p className="mt-2 flex items-baseline gap-2">
            <span className="latin text-[44px] leading-[56px] font-bold">{formatNumber(car.price)}</span>
            <span className="text-xs text-graphite">{d.currency}</span>
          </p>
          <div className="my-4 h-px bg-silver" />
          <p className="text-sm">{fmt(d.calc.selectedColor, { c: l(color?.name) })}</p>
        </SidePanel>
        <p className="text-sm text-graphite">{d.calc.editHint}</p>
        <button onClick={() => goStep(1)} className="self-start text-sm text-brand hover:text-brand-dark">
          {d.calc.editData}
        </button>
      </>
    ),
    3: (
      <SidePanel className="flex flex-col gap-[13px]">
        <p className="text-xs font-medium text-brand-dark">{d.calc.estimateStatus}</p>
        <p className="text-base font-semibold">{d.calc.estimateTitle}</p>
        <p className="latin text-[52px] leading-[64px] font-black md:text-display md:leading-display" aria-live="polite">
          ≈ {formatNumber(est.monthly)}
        </p>
        <p className="text-sm text-graphite">{fmt(d.calc.perMonthFor, { n: s.term })}</p>
        <div className="h-px bg-silver" />
        {summaryRows([
          [d.calc.carPrice, est.price],
          [d.calc.downPayment, est.downPayment],
          [d.calc.financed, est.financed],
        ])}
        <div className="h-px bg-silver" />
        {summaryRows([
          [d.calc.totalInstallments, est.totalInstallments],
          [d.calc.profit, est.profit],
          [d.calc.totalWithDown, est.totalWithDown, true],
        ])}
        <p className="text-xs font-medium text-graphite">{d.calc.sar}</p>
        <div className="h-px bg-silver" />
        <p className="text-xs font-medium text-graphite">{d.calc.disclaimer}</p>
        <button onClick={() => goStep(2)} className="self-start text-xs font-medium text-brand hover:text-brand-dark">
          {d.calc.editCar}
        </button>
      </SidePanel>
    ),
    4: (
      <>
        <SidePanel className="flex flex-col gap-3">
          <h3 className="text-h3 font-semibold">{d.steps.summary}</h3>
          <p className="latin text-base font-semibold">
            {car.brand.name} {car.model}
          </p>
          <p className="text-sm text-graphite">
            <span className="latin">{car.year}</span> · {l(color?.name)} · {d.enums.transmission[car.transmission]}
          </p>
          <div className="h-px bg-silver" />
          <p className="text-sm">{d.calc.estimateTitle}</p>
          <p className="text-h1 leading-[56px] font-bold">
            ≈ <span className="latin">{formatNumber(est.monthly)}</span> {d.currency}
          </p>
          <div className="h-px bg-silver" />
          {(
            [
              [d.calc.carPrice, `${formatNumber(est.price)} ${d.currency}`],
              [d.calc.downPayment, `${formatNumber(est.downPayment)} ${d.currency}`],
              [d.calc.financed, `${formatNumber(est.financed)} ${d.currency}`],
              [d.calc.term2, fmt(d.calc.monthsN, { n: s.term })],
            ] as const
          ).map(([k, v]) => (
            <div key={k} className="flex justify-between gap-3 text-sm">
              <span className="font-semibold">{k}</span>
              <span className="text-graphite">{v}</span>
            </div>
          ))}
          <p className="text-xs text-graphite">{d.calc.resultNote}</p>
          {s.requestId && <p className="latin text-xs text-graphite">#{s.requestId}</p>}
        </SidePanel>
        <Button
          variant="outline"
          size="lg"
          className="rounded-[8px] border-silver"
          onClick={() => setS({ ...initial, contact: s.contact, carSlug: s.carSlug, step: 2 })}
        >
          {d.calc.restart}
        </Button>
        <p className="text-xs text-graphite">{d.calc.restartNote}</p>
      </>
    ),
  };

  const headings: Record<number, [string, ReactNode]> = {
    1: [d.steps.startTitle, d.calc.startText],
    2: [d.calc.carTitle, d.calc.carText],
    3: [d.calc.financeTitle, `${car.brand.name} ${car.model}  ·  ${l(color?.name)}`],
    4: [d.steps.underReview, <span className="whitespace-pre-line">{fmt(d.calc.doneText, { car: `${car.brand.name} ${car.model}` })}</span>],
  };

  return (
    <div>
      <StepsHeader title={d.calc.title} step={s.step} onStepClick={goStep} />
      <StepsWorkspace
        main={
          <div key={s.step}>
            <StepHeading title={headings[s.step][0]} text={headings[s.step][1]} />
            {s.step === 1 ? step1 : s.step === 2 ? step2 : s.step === 3 ? step3 : step4}
          </div>
        }
        side={sides[s.step]}
      />
    </div>
  );
}

function StepNav({ next, prev, onNext, onPrev, disabled }: { next: string; prev: string; onNext: () => void; onPrev: () => void; disabled?: boolean }) {
  return (
    <div className="flex flex-col gap-4 border-t border-silver pt-5 sm:flex-row">
      <Button variant="dark" size="lg" className="flex-1 rounded-[8px]" onClick={onNext} disabled={disabled}>
        {next}
      </Button>
      <Button variant="outline" size="lg" className="rounded-[8px] border-silver sm:w-[216px]" onClick={onPrev}>
        {prev}
      </Button>
    </div>
  );
}
