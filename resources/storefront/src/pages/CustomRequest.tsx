import { useEffect, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useI18n } from '@/i18n/I18nProvider';
import { useAsync } from '@/hooks/useAsync';
import { getCar } from '@/services/cars';
import { registerInterest, submitCustomRequest } from '@/services/leads';
import StepsHeader, { NextStepsList, SidePanel, StepHeading, StepsWorkspace } from '@/components/steps/StepsHeader';
import { CarPicker, ContactStep, emptyContact, loadState, MoneyField, saveState, YesNo, type ContactData } from '@/components/steps/shared';
import { Button, ButtonLink, FieldShell, Img, RadioCard, inputClass } from '@/components/ui';
import { StepsSkeleton } from '@/components/ui/Skeleton';
import { formatNumber } from '@/lib/format';
import { routes } from '@/routes';

const KEY = 'alaraba.custom-request';

interface State {
  step: number;
  contact: ContactData;
  mode: 'catalog' | 'manual';
  carSlug: string;
  carName: string;
  salary: string;
  obligations: string;
  personalLoan: boolean | null;
  mortgage: boolean | null;
  requestId?: string;
}
const initial: State = {
  step: 1,
  contact: emptyContact,
  mode: 'catalog',
  carSlug: '',
  carName: '',
  salary: '',
  obligations: '',
  personalLoan: null,
  mortgage: null,
};

export default function CustomRequest() {
  const { d, fmt } = useI18n();
  const [params] = useSearchParams();
  const paramCar = params.get('car') ?? '';
  const [s, setS] = useState<State>(() => {
    const saved = loadState(KEY, initial);
    if (paramCar) {
      return {
        ...saved,
        step: saved.carSlug === paramCar && saved.step === 4 ? 1 : saved.step === 2 ? 1 : saved.step,
        mode: 'catalog',
        carSlug: paramCar,
        carName: '',
        requestId: undefined,
      };
    }
    return saved;
  });
  // Only the chosen catalog car is loaded; the picker searches the catalog itself.
  const { data: car, loading } = useAsync(() => getCar(s.carSlug), [s.carSlug]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const patch = (p: Partial<State>) => setS((prev) => ({ ...prev, ...p }));

  useEffect(() => {
    if (paramCar && paramCar !== s.carSlug) {
      setS((prev) => ({
        ...prev,
        step: 1,
        mode: 'catalog',
        carSlug: paramCar,
        carName: '',
        requestId: undefined,
      }));
    }
  }, [paramCar, s.carSlug]);

  useEffect(() => {
    saveState(KEY, s);
  }, [s]);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [s.step]);

  if (loading && s.carSlug && s.step !== 2) return <StepsSkeleton />;

  const carOk = s.mode === 'catalog' ? !!car : s.carName.trim().length >= 2;
  const carLabel = s.mode === 'catalog' ? (car ? `${car.brand.name} ${car.model}` : '') : s.carName.trim();
  const carSub = s.mode === 'catalog' ? `${d.custom.fromOurCars} · ${car?.year ?? ''}` : d.custom.manualEntry;
  const goStep = (step: number) => patch({ step });

  const carSummary =
    s.mode === 'catalog' && car ? (
      <div className="flex flex-col gap-3">
        <div className="aspect-[5/4] w-full overflow-hidden rounded-[8px] bg-[#e4e4e2]">
          <Img src={car.image} alt={carLabel} sizes="320px" className="size-full object-cover object-[center_58%]" />
        </div>
        <div>
          <p className="latin text-base font-semibold">{carLabel}</p>
          <p className="mt-1 text-xs text-graphite">{carSub}</p>
        </div>
        <div className="flex items-center justify-between border-t border-silver pt-3 text-sm">
          <div>
            <p className="text-xs text-graphite">{d.common.cashPrice}</p>
            <p className="font-semibold">
              {formatNumber(car.price)} {d.currency}
            </p>
          </div>
          {car.monthly > 0 && (
            <div className="text-end">
              <p className="text-xs text-graphite">{d.common.monthly}</p>
              <p className="font-semibold text-brand-dark">
                {formatNumber(car.monthly)} {d.currency}
              </p>
            </div>
          )}
        </div>
      </div>
    ) : null;

  const submit = async () => {
    setBusy(true);
    setError(false);
    try {
      const res = await submitCustomRequest({
        source: 'custom_request',
        full_name: s.contact.name.trim(),
        phone: s.contact.phone,
        city: s.contact.city.trim(),
        consent: s.contact.consent,
        car_mode: s.mode,
        car_id: s.mode === 'catalog' ? car?.id : undefined,
        car_name: s.mode === 'manual' ? s.carName.trim() : carLabel,
        monthly_salary: Number(s.salary),
        monthly_obligations: Number(s.obligations || 0),
        has_personal_loan: !!s.personalLoan,
        has_mortgage: !!s.mortgage,
      });
      patch({ step: 4, requestId: res.id });
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  };

  const steps: Record<number, { title: string; text: ReactNode; main: ReactNode; side: ReactNode }> = {
    1: {
      title: d.steps.startTitle,
      text: d.custom.startText,
      main: (
        <ContactStep
          value={s.contact}
          onChange={(contact) => patch({ contact })}
          busy={busy}
          onNext={async () => {
            setBusy(true);
            try {
              await registerInterest({ source: 'custom_request', full_name: s.contact.name, phone: s.contact.phone, city: s.contact.city, consent: true });
            } catch {
              /* optional */
            } finally {
              setBusy(false);
              goStep(car && s.mode === 'catalog' && paramCar ? 3 : 2);
            }
          }}
        />
      ),
      side: (
        <SidePanel>
          <h3 className="text-h3 font-semibold">{carSummary ? d.custom.requested : d.custom.sideTitle}</h3>
          {carSummary ? <div className="mt-4">{carSummary}</div> : <p className="mt-3 text-sm text-graphite">{d.custom.sideText}</p>}
        </SidePanel>
      ),
    },
    2: {
      title: d.custom.carTitle,
      text: d.custom.carText,
      main: (
        <div className="flex flex-col gap-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <RadioCard name="mode" checked={s.mode === 'catalog'} onSelect={() => patch({ mode: 'catalog' })} className="h-[52px] justify-start">
              {d.custom.fromList}
            </RadioCard>
            <RadioCard name="mode" checked={s.mode === 'manual'} onSelect={() => patch({ mode: 'manual' })} className="h-[52px] justify-start">
              {d.custom.manual}
            </RadioCard>
          </div>

          {s.mode === 'catalog' ? (
            <FieldShell label={d.custom.car} required>
              <CarPicker value={car} onChange={(c) => patch({ carSlug: c.slug })} variant="simple" />
            </FieldShell>
          ) : (
            <FieldShell label={d.custom.carName} required hint={d.custom.carNameHint} htmlFor="car-name">
              <input
                id="car-name"
                value={s.carName}
                onChange={(e) => patch({ carName: e.target.value })}
                placeholder={fmt(d.steps.example, { v: 'Toyota RAV4' })}
                className={inputClass(false, 'font-normal')}
                autoFocus
              />
            </FieldShell>
          )}

          <StepNav next={d.steps.nextFinance} prev={d.steps.prevData} onNext={() => goStep(3)} onPrev={() => goStep(1)} disabled={!carOk} />
        </div>
      ),
      side: (
        <SidePanel>
          <h3 className="text-h3 font-semibold">{s.mode === 'catalog' ? d.custom.twoWays : d.custom.outside}</h3>
          <p className="mt-3 text-sm text-graphite">{s.mode === 'catalog' ? d.custom.twoWaysText : d.custom.outsideText}</p>
        </SidePanel>
      ),
    },
    3: {
      title: d.custom.financeTitle,
      text: d.custom.financeText,
      main: (
        <div className="flex flex-col gap-6">
          <div className="grid gap-5 sm:grid-cols-2">
            <MoneyField label={d.steps.salary} value={s.salary} onChange={(v) => patch({ salary: v })} placeholder={fmt(d.steps.example, { v: '15,000' })} />
            <MoneyField label={d.steps.obligations} value={s.obligations} onChange={(v) => patch({ obligations: v })} placeholder={fmt(d.steps.example, { v: '0' })} />
          </div>
          <div className="border-b border-silver">
            <YesNo inline name="personal" label={d.steps.personalLoan} value={s.personalLoan} onChange={(v) => patch({ personalLoan: v })} />
            <YesNo inline name="mortgage" label={d.steps.mortgage} value={s.mortgage} onChange={(v) => patch({ mortgage: v })} />
          </div>
          {error && <p className="text-sm text-brand-dark">{d.common.error}</p>}
          <StepNav
            next={d.custom.submit}
            prev={d.steps.prevCar}
            onNext={submit}
            onPrev={() => goStep(2)}
            disabled={busy || !(Number(s.salary) > 0 && s.personalLoan !== null && s.mortgage !== null)}
          />
        </div>
      ),
      side: (
        <SidePanel>
          <h3 className="text-h3 font-semibold">{d.custom.requested}</h3>
          {carSummary ? (
            <div className="mt-4">{carSummary}</div>
          ) : (
            <>
              <p className="latin mt-4 text-base font-semibold">{carLabel}</p>
              <p className="mt-2 text-sm text-graphite">{carSub}</p>
            </>
          )}
        </SidePanel>
      ),
    },
    4: {
      title: d.steps.underReview,
      text: d.custom.doneText,
      main: (
        <div className="flex flex-col gap-6">
          <div className="rounded-[8px] bg-neutral px-4 py-4 text-sm">{d.custom.doneNote}</div>
          <div className="flex flex-col gap-3">
            <h3 className="text-h3 font-semibold">{d.steps.whatsNow}</h3>
            <NextStepsList items={d.custom.doneSteps} />
          </div>
          <div className="flex flex-col gap-4 sm:flex-row">
            <ButtonLink to={routes.contact} variant="dark" size="lg" className="flex-1 rounded-[8px]">
              {d.steps.followUp}
            </ButtonLink>
            <ButtonLink to={routes.cars} variant="outline" size="lg" className="rounded-[8px] border-silver sm:w-[216px]">
              {d.common.browseCars}
            </ButtonLink>
          </div>
        </div>
      ),
      side: (
        <>
          <SidePanel>
            <h3 className="text-h3 font-semibold">{d.steps.summary}</h3>
            <div className="my-4 h-px bg-silver" />
            <p className="mb-3 text-sm text-graphite">{d.custom.requested}</p>
            {carSummary ?? (
              <>
                <p className="latin text-base font-semibold">{carLabel}</p>
                <p className="mt-3 text-sm text-graphite">{carSub}</p>
              </>
            )}
            {s.requestId && <p className="latin mt-3 text-xs text-graphite">#{s.requestId}</p>}
          </SidePanel>
          <Button variant="outline" size="lg" className="rounded-[8px] border-silver" onClick={() => setS({ ...initial, contact: s.contact })}>
            {d.custom.restart}
          </Button>
        </>
      ),
    },
  };

  const cur = steps[s.step] ?? steps[1];

  return (
    <div>
      <StepsHeader title={d.custom.title} step={s.step} onStepClick={goStep} />
      <StepsWorkspace
        main={
          <div key={s.step}>
            <StepHeading title={cur.title} text={cur.text} />
            {cur.main}
          </div>
        }
        side={cur.side}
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
