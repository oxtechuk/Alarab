import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useI18n } from '@/i18n/I18nProvider';
import { Button, Checkbox, Chevron, Img, RadioCard, TextField } from '@/components/ui';
import { useAsync } from '@/hooks/useAsync';
import { searchCars } from '@/services/cars';
import { cn, digitsOnly, formatNumber, isSaudiMobile } from '@/lib/format';
import type { Car } from '@/types';

/* ============ Contact details (step 1) ============ */
export interface ContactData {
  name: string;
  phone: string;
  city: string;
  consent: boolean;
}
export const emptyContact: ContactData = { name: '', phone: '', city: '', consent: false };

export function validateContact(c: ContactData, d: ReturnType<typeof useI18n>['d']) {
  return {
    name: c.name.trim().length < 3 ? d.common.required : '',
    phone: !c.phone ? d.common.required : !isSaudiMobile(c.phone) ? d.common.invalidPhone : '',
    city: c.city.trim().length < 2 ? d.common.required : '',
  };
}

export function ContactStep({
  value,
  onChange,
  onNext,
  busy,
  footnote,
}: {
  value: ContactData;
  onChange: (v: ContactData) => void;
  onNext: () => void;
  busy?: boolean;
  footnote?: string;
}) {
  const { d } = useI18n();
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const errors = validateContact(value, d);
  const valid = !Object.values(errors).some(Boolean) && value.consent;
  const err = (k: keyof typeof errors) => (touched[k] ? errors[k] : '');
  const blur = (k: string) => () => setTouched((t) => ({ ...t, [k]: true }));

  return (
    <form
      noValidate
      className="flex flex-col gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        setTouched({ name: true, phone: true, city: true });
        if (valid) onNext();
      }}
    >
      <TextField
        label={d.steps.fullName}
        required
        placeholder={d.steps.fullNamePh}
        value={value.name}
        onChange={(e) => onChange({ ...value, name: e.target.value })}
        onBlur={blur('name')}
        error={err('name')}
        autoComplete="name"
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          label={d.steps.phone}
          required
          placeholder="05••••••••"
          inputMode="numeric"
          dir="ltr"
          value={value.phone}
          onChange={(e) => onChange({ ...value, phone: digitsOnly(e.target.value).slice(0, 10) })}
          onBlur={blur('phone')}
          error={err('phone')}
          autoComplete="tel"
          className="latin rtl:text-right"
        />
        <TextField
          label={d.steps.city}
          required
          placeholder={d.steps.cityPh}
          value={value.city}
          onChange={(e) => onChange({ ...value, city: e.target.value })}
          onBlur={blur('city')}
          error={err('city')}
          autoComplete="address-level2"
        />
      </div>
      <div className="rounded-[8px] bg-neutral px-4 py-3">
        <Checkbox checked={value.consent} onChange={(v) => onChange({ ...value, consent: v })}>
          {d.steps.consent}
        </Checkbox>
      </div>
      <div className="flex flex-col gap-2 border-t border-silver pt-6">
        <Button type="submit" variant="dark" size="lg" disabled={!valid || busy} className="w-full rounded-[8px]">
          {d.steps.nextCar}
        </Button>
        {footnote && <p className="text-xs text-graphite">{footnote}</p>}
      </div>
    </form>
  );
}

/* ============ Car picker (searchable dropdown) ============ */
/**
 * Lists the newest cars and searches the catalog as the visitor types (GET /cars/search),
 * so the page never loads the whole catalog.
 */
export function CarPicker({
  value,
  onChange,
  variant = 'rich',
  placeholder,
  exclude,
  autoOpen = false,
}: {
  /** Selected car (loaded by the page from its slug) */
  value?: Car | null;
  onChange: (car: Car) => void;
  variant?: 'rich' | 'simple';
  placeholder?: string;
  /** Slug to leave out (the other car on the compare page) */
  exclude?: string;
  autoOpen?: boolean;
}) {
  const { d } = useI18n();
  const [open, setOpen] = useState(autoOpen);
  const [term, setTerm] = useState('');
  const [debounced, setDebounced] = useState('');
  const ref = useRef<HTMLDivElement>(null);
  const selected = value ?? undefined;
  const { data: results, loading } = useAsync(() => searchCars(debounced), [debounced]);
  const cars = (results ?? []).filter((c) => c.slug !== exclude);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(term), 300);
    return () => clearTimeout(t);
  }, [term]);

  useEffect(() => {
    const close = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={cn(
          'flex w-full items-center gap-4 rounded-[8px] border bg-white text-start transition-colors',
          open ? 'border-ink' : 'border-graphite hover:border-ink',
          variant === 'rich' && selected ? 'p-4' : 'h-14 px-4',
        )}
      >
        {variant === 'rich' && selected ? (
          <>
            <div className="flex flex-1 flex-col gap-2">
              <span className="latin text-h3 leading-[29px] font-semibold">
                {selected.brand.name} {selected.model}
              </span>
              <span className="text-sm text-graphite">
                <span className="latin">{selected.year}</span> · {d.enums.fuel[selected.fuel]} · {d.enums.transmission[selected.transmission]}
              </span>
            </div>
            <Img src={selected.image} alt="" className="h-20 w-[120px] shrink-0 rounded-[6px] bg-charcoal object-contain" />
          </>
        ) : (
          <span className={cn('flex-1 text-base', selected ? 'latin font-semibold' : 'text-graphite')}>
            {selected ? `${selected.brand.name} ${selected.model}` : placeholder ?? d.custom.choose}
          </span>
        )}
        <Chevron up={open} className="shrink-0" />
      </button>

      {open && (
        <div className="absolute inset-x-0 top-full z-20 mt-2 animate-fade-in overflow-hidden rounded-[8px] border border-silver bg-white shadow-xl">
          <div className="border-b border-silver p-2">
            <input
              autoFocus
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder={d.cars.searchPlaceholder}
              aria-label={d.cars.searchPlaceholder}
              className="h-10 w-full rounded-[6px] bg-neutral px-3 text-sm outline-none placeholder:text-graphite"
            />
          </div>
          {loading ? (
            <div className="flex flex-col gap-2 p-3" role="status" aria-busy="true">
              {Array.from({ length: 4 }, (_, i) => (
                <span key={i} className="block h-10 animate-pulse rounded-[6px] bg-neutral" />
              ))}
            </div>
          ) : cars.length === 0 ? (
            <p className="px-4 py-6 text-center text-sm text-graphite">{d.common.noResults}</p>
          ) : (
        <ul role="listbox" className="max-h-80 overflow-y-auto">
          {cars.map((c) => (
            <li key={c.slug} role="option" aria-selected={c.slug === selected?.slug} className="border-b border-silver last:border-0">
              <button
                type="button"
                onClick={() => {
                  onChange(c);
                  setOpen(false);
                  setTerm('');
                }}
                className={cn(
                  'flex w-full items-center gap-4 px-4 py-3 text-start hover:bg-neutral',
                  c.slug === selected?.slug && 'bg-neutral',
                )}
              >
                {variant === 'rich' && <Img src={c.image} alt="" className="h-10 w-16 shrink-0 object-contain" />}
                <span className="latin flex-1 text-base font-semibold">
                  {c.brand.name} {c.model}
                </span>
                <span className="latin text-xs text-graphite">
                  {variant === 'rich' ? `${formatNumber(c.price)} ${d.currency}` : c.year}
                </span>
              </button>
            </li>
          ))}
        </ul>
          )}
        </div>
      )}
    </div>
  );
}

/* ============ Yes/No question ============ */
export function YesNo({
  label,
  value,
  onChange,
  name,
  inline = false,
}: {
  label: string;
  value: boolean | null;
  onChange: (v: boolean) => void;
  name: string;
  inline?: boolean;
}) {
  const { d } = useI18n();
  return (
    <fieldset className={cn('flex gap-[18px]', inline ? 'items-center justify-between border-t border-silver py-3' : 'flex-col')}>
      <legend className={cn('text-base font-semibold', inline ? 'float-start' : 'mb-[18px]')}>{label}</legend>
      <div className={cn('grid grid-cols-2 gap-2', inline ? 'w-[174px]' : '')}>
        <RadioCard name={name} checked={value === true} onSelect={() => onChange(true)}>
          {d.common.yes}
        </RadioCard>
        <RadioCard name={name} checked={value === false} onSelect={() => onChange(false)}>
          {d.common.no}
        </RadioCard>
      </div>
    </fieldset>
  );
}

/* ============ Amount field (SAR) ============ */
export function MoneyField({
  label,
  value,
  onChange,
  placeholder,
  hint,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  hint?: ReactNode;
}) {
  const { d } = useI18n();
  return (
    <TextField
      label={label}
      inputMode="numeric"
      placeholder={placeholder}
      value={value ? formatNumber(Number(value)) : ''}
      onChange={(e) => onChange(digitsOnly(e.target.value).slice(0, 9))}
      suffix={d.currency}
      hint={hint}
      className="latin"
    />
  );
}

/* ============ Session storage ============ */
export function loadState<T>(key: string, fallback: T): T {
  try {
    const raw = sessionStorage.getItem(key);
    return raw ? { ...fallback, ...JSON.parse(raw) } : fallback;
  } catch {
    return fallback;
  }
}
export function saveState<T>(key: string, value: T) {
  try {
    sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore */
  }
}
