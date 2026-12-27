import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useI18n } from '@/i18n/I18nProvider';
import { useAsync } from '@/hooks/useAsync';
import { getFaqs, getSettings } from '@/services/content';
import { submitContact } from '@/services/leads';
import { Breadcrumb, Button, Checkbox, Chevron, Eyebrow, TextArea, TextField } from '@/components/ui';
import { LinesSkeleton } from '@/components/ui/Skeleton';
import { cn, digitsOnly, isEmail, isSaudiMobile } from '@/lib/format';
import { routes } from '@/routes';

function ContactForm() {
  const { d } = useI18n();
  const [form, setForm] = useState({ name: '', phone: '', email: '', subject: 0, message: '', consent: false });
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');

  const errors = {
    name: form.name.trim().length < 3 ? d.common.required : '',
    phone: !form.phone ? d.common.required : !isSaudiMobile(form.phone) ? d.common.invalidPhone : '',
    email: form.email && !isEmail(form.email) ? d.common.invalidEmail : '',
    message: form.message.trim().length < 5 ? d.common.required : '',
  };
  const valid = !Object.values(errors).some(Boolean) && form.consent;
  const err = (k: keyof typeof errors) => (touched[k] ? errors[k] : '');
  const blur = (k: string) => () => setTouched((t) => ({ ...t, [k]: true }));

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setTouched({ name: true, phone: true, email: true, message: true });
    if (!valid) return;
    setStatus('sending');
    try {
      await submitContact({
        source: 'contact_form',
        full_name: form.name.trim(),
        phone: form.phone,
        email: form.email || undefined,
        subject: form.subject,
        message: form.message.trim(),
        consent: form.consent,
      });
      setStatus('sent');
      setForm({ name: '', phone: '', email: '', subject: 0, message: '', consent: false });
      setTouched({});
    } catch {
      setStatus('error');
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          label={d.contact.fullName}
          required
          placeholder={d.contact.fullNamePh}
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          onBlur={blur('name')}
          error={err('name')}
          autoComplete="name"
          className="h-[52px] font-normal"
        />
        <TextField
          label={d.contact.mobile}
          required
          placeholder="05xxxxxxxx"
          inputMode="numeric"
          dir="ltr"
          value={form.phone}
          onChange={(e) => setForm({ ...form, phone: digitsOnly(e.target.value).slice(0, 10) })}
          onBlur={blur('phone')}
          error={err('phone')}
          autoComplete="tel"
          className="latin h-[52px] font-normal rtl:text-right"
        />
      </div>
      <TextField
        label={d.contact.emailOpt}
        type="email"
        placeholder="name@example.com"
        dir="ltr"
        value={form.email}
        onChange={(e) => setForm({ ...form, email: e.target.value })}
        onBlur={blur('email')}
        error={err('email')}
        autoComplete="email"
        className="latin h-[52px] font-normal rtl:text-right"
      />

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-3 text-base font-semibold text-charcoal">{d.contact.subject}</legend>
        <div className="flex flex-wrap gap-2">
          {d.contact.subjects.map((s, i) => (
            <button
              key={s}
              type="button"
              onClick={() => setForm({ ...form, subject: i })}
              aria-pressed={form.subject === i}
              className={cn(
                'h-[43px] rounded-[6px] border px-3.5 text-xs transition-colors',
                form.subject === i ? 'border-charcoal bg-neutral font-semibold text-ink' : 'border-silver text-graphite hover:border-graphite',
              )}
            >
              {s}
            </button>
          ))}
        </div>
      </fieldset>

      <TextArea
        label={d.contact.message}
        required
        placeholder={d.contact.messagePh}
        value={form.message}
        onChange={(e) => setForm({ ...form, message: e.target.value })}
        onBlur={blur('message')}
        error={err('message')}
        hint={d.contact.messageHint}
      />

      <div className="h-px bg-silver" />
      <Checkbox checked={form.consent} onChange={(v) => setForm({ ...form, consent: v })}>
        {d.contact.consent}
      </Checkbox>

      <div className="flex flex-col items-start gap-3">
        <Button type="submit" variant="dark" size="lg" disabled={!valid || status === 'sending'} className="min-w-[184px] disabled:border disabled:border-silver">
          {status === 'sending' ? d.contact.sending : d.contact.send}
        </Button>
        {status === 'sent' && (
          <p className="rounded-[6px] bg-neutral px-4 py-3 text-sm" role="status">
            ✓ {d.contact.sent}
          </p>
        )}
        {status === 'error' && <p className="text-sm text-brand-dark">{d.common.error}</p>}
      </div>
    </form>
  );
}

function Faqs() {
  const { d, l } = useI18n();
  const { data: faqs, loading } = useAsync(getFaqs, []);
  // undefined = visitor has not clicked yet → the first question starts open
  const [open, setOpen] = useState<number | null | undefined>(undefined);
  const openId = open === undefined ? (faqs?.[0]?.id ?? null) : open;
  if (!loading && !faqs?.length) return null;
  return (
    <section className="container-x grid gap-10 py-16 lg:grid-cols-[minmax(0,1fr)_754px]">
      <div className="flex flex-col gap-2">
        <h2 className="text-[28px] leading-[40px] font-bold sm:text-[34px] sm:leading-[46px] md:text-h1 md:leading-h1">{d.contact.faqTitle}</h2>
        <p className="text-sm text-graphite">{d.contact.faqText}</p>
      </div>
      <div className="border-t border-silver">
        {loading && <LinesSkeleton lines={5} className="pt-4" />}
        {faqs?.map((f) => {
          const isOpen = openId === f.id;
          return (
            <div key={f.id} className="border-b border-silver">
              <button
                onClick={() => setOpen(isOpen ? null : f.id)}
                className="flex w-full items-center justify-between gap-4 py-4 text-start"
                aria-expanded={isOpen}
              >
                <span className="text-base font-semibold">{l(f.question)}</span>
                <Chevron up={isOpen} className="shrink-0 text-brand-dark" />
              </button>
              <div className={cn('grid transition-all duration-300', isOpen ? 'grid-rows-[1fr] pb-4' : 'grid-rows-[0fr]')}>
                <p className="overflow-hidden text-sm leading-[22px] text-graphite">{l(f.answer)}</p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default function Contact() {
  const { d, l } = useI18n();
  const { data: s } = useAsync(getSettings, []);

  return (
    <div>
      <section className="bg-neutral">
        <div className="container-x flex flex-col gap-10 py-12 md:flex-row md:items-end md:justify-between">
          <div className="flex flex-col gap-4">
            <Breadcrumb items={[{ label: d.common.home, to: routes.home }, { label: d.contact.title }]} />
            <Eyebrow className="mt-8">{d.contact.eyebrow}</Eyebrow>
            <h1 className="text-[36px] leading-[48px] font-black sm:text-[44px] sm:leading-[56px] md:text-display md:leading-[84px]">{d.contact.title}</h1>
            <p className="text-lead text-graphite">{d.contact.subtitle}</p>
          </div>
          {s && (
            <dl className="w-full border-t border-silver md:w-[372px]">
              <div className="flex items-center justify-between border-b border-silver py-3.5">
                <dt className="text-xs text-graphite">{d.contact.phone}</dt>
                <dd>
                  <a href={`tel:${s.phone.replace(/\s/g, '')}`} dir="ltr" className="latin text-sm hover:text-brand-dark">
                    {s.phone}
                  </a>
                </dd>
              </div>
              <div className="flex items-center justify-between border-b border-silver py-3.5">
                <dt className="text-xs text-graphite">{d.contact.email}</dt>
                <dd>
                  <a href={`mailto:${s.email}`} className="latin text-sm hover:text-brand-dark">
                    {s.email}
                  </a>
                </dd>
              </div>
              <div className="flex items-center justify-between py-3.5">
                <dt className="text-xs text-graphite">{d.contact.always}</dt>
                <dd>
                  <a href={`https://wa.me/${s.whatsapp}`} target="_blank" rel="noreferrer" className="text-sm text-brand-dark hover:text-brand">
                    {d.contact.whatsapp}
                  </a>
                </dd>
              </div>
            </dl>
          )}
        </div>
      </section>

      <section className="container-x grid gap-10 py-16 lg:grid-cols-[minmax(0,1fr)_760px]">
        <div className="flex flex-col gap-3">
          <h2 className="text-[28px] leading-[40px] font-bold md:text-h2 md:leading-h2">{d.contact.formTitle}</h2>
          <p className="text-sm whitespace-pre-line text-graphite">{d.contact.formText}</p>
        </div>
        <ContactForm />
      </section>

      {s && (
        <section className="bg-neutral">
          <div className="container-x grid gap-10 py-12 md:grid-cols-2">
            <div className="flex flex-col gap-3">
              <h2 className="text-[28px] leading-[40px] font-bold">{d.contact.visit}</h2>
              <p className="text-lead font-semibold">{l(s.address)}</p>
              <p className="text-sm text-graphite">{l(s.addressLine)}</p>
              {s.mapUrl && (
                <a href={s.mapUrl} target="_blank" rel="noreferrer" className="mt-2 text-lead font-semibold text-brand-dark hover:text-brand">
                  {d.contact.openMap}
                </a>
              )}
            </div>
            {s.hours.length > 0 && (
            <div className="flex flex-col gap-3 md:max-w-[510px] md:justify-self-end">
              <h2 className="text-[28px] leading-[40px] font-bold">{d.contact.hours}</h2>
              <dl className="border-t border-silver">
                {s.hours.map((h, i) => (
                  <div key={i} className="flex items-center justify-between gap-10 border-b border-silver py-3">
                    <dt className="text-sm text-graphite">{l(h.days)}</dt>
                    <dd className="text-sm font-semibold">{l(h.time)}</dd>
                  </div>
                ))}
              </dl>
            </div>
            )}
          </div>
        </section>
      )}

      <section className="container-x pt-12">
        <Link to={routes.cars} className="block overflow-hidden rounded-[10px] shadow-sm transition-transform duration-300 hover:scale-[1.005]">
          <img
            src={`${import.meta.env.BASE_URL}images/banners/banner-rock-16x9.webp`}
            alt={d.common.browseCars}
            width={1920}
            height={1080}
            loading="lazy"
            className="h-auto w-full"
          />
        </Link>
      </section>

      <Faqs />
    </div>
  );
}
