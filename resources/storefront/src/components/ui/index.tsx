import { forwardRef, useId, useMemo, useState, type ButtonHTMLAttributes, type ImgHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { Link, type LinkProps } from 'react-router-dom';
import { useI18n } from '@/i18n/I18nProvider';
import { cn } from '@/lib/format';

/* ================= Buttons ================= */
type Variant = 'primary' | 'dark' | 'outline' | 'outlineLight' | 'ghost';
type Size = 'sm' | 'md' | 'lg';

const variants: Record<Variant, string> = {
  primary: 'bg-brand text-white hover:bg-brand-dark',
  dark: 'bg-charcoal text-white hover:bg-ink',
  outline: 'bg-white text-ink border border-graphite/60 hover:border-ink',
  outlineLight: 'bg-transparent text-white border border-white/70 hover:bg-white hover:text-ink',
  ghost: 'bg-transparent text-ink hover:text-brand-dark',
};
const sizes: Record<Size, string> = {
  sm: 'h-10 px-4 text-sm',
  md: 'h-11 px-4 text-base font-semibold',
  lg: 'h-[52px] px-6 text-base font-semibold',
};
const disabledCls = 'disabled:bg-neutral disabled:text-graphite disabled:border-neutral disabled:hover:bg-neutral';

export function buttonClass(variant: Variant = 'primary', size: Size = 'md', extra?: string) {
  return cn(
    'inline-flex items-center justify-center gap-2 rounded-[6px] whitespace-nowrap transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
    variants[variant],
    sizes[size],
    disabledCls,
    extra,
  );
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}
export function Button({ variant, size, className, type = 'button', ...rest }: ButtonProps) {
  return <button type={type} className={buttonClass(variant, size, className)} {...rest} />;
}

interface ButtonLinkProps extends LinkProps {
  variant?: Variant;
  size?: Size;
}
export function ButtonLink({ variant, size, className, ...rest }: ButtonLinkProps) {
  return <Link className={buttonClass(variant, size, className)} {...rest} />;
}

/* ================= Arrow ================= */
/** "Forward" arrow that flips with the page direction (← in Arabic, → in English) */
export function Arrow({ className, back = false }: { className?: string; back?: boolean }) {
  const { dir } = useI18n();
  const forward = dir === 'rtl' ? '←' : '→';
  const backward = dir === 'rtl' ? '→' : '←';
  return (
    <span aria-hidden className={cn('latin font-semibold leading-none', className)}>
      {back ? backward : forward}
    </span>
  );
}

/** Text link with an arrow (e.g. "Request car ←") */
export function ArrowLink({
  to,
  children,
  tone = 'ink',
  className,
}: {
  to: string;
  children: ReactNode;
  tone?: 'ink' | 'brand' | 'muted' | 'light';
  className?: string;
}) {
  const tones = {
    ink: 'text-ink hover:text-brand-dark',
    brand: 'text-brand-dark hover:text-brand',
    muted: 'text-graphite hover:text-ink',
    light: 'text-white hover:text-tint',
  };
  return (
    <Link to={to} className={cn('group inline-flex items-center gap-2 text-sm whitespace-nowrap transition-colors', tones[tone], className)}>
      <span>{children}</span>
      <Arrow className="text-base transition-transform group-hover:-translate-x-0.5 ltr:group-hover:translate-x-0.5" />
    </Link>
  );
}

/* ================= Form fields ================= */
interface FieldShellProps {
  label?: ReactNode;
  required?: boolean;
  error?: string;
  hint?: ReactNode;
  htmlFor?: string;
  children: ReactNode;
  className?: string;
}
export function FieldShell({ label, required, error, hint, htmlFor, children, className }: FieldShellProps) {
  return (
    <div className={cn('flex flex-col gap-2', className)}>
      {label && (
        <label htmlFor={htmlFor} className="text-base font-semibold text-charcoal">
          {label}
          {required && <span className="ms-1">*</span>}
        </label>
      )}
      {children}
      {error ? (
        <p className="text-xs text-brand-dark" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-graphite">{hint}</p>
      ) : null}
    </div>
  );
}

export const inputClass = (error?: boolean, extra?: string) =>
  cn(
    'h-14 w-full rounded-[8px] border bg-white px-4 text-base font-semibold text-charcoal outline-none transition-colors placeholder:font-normal placeholder:text-graphite',
    error ? 'border-brand bg-tint text-brand-dark' : 'border-graphite focus:border-brand',
    extra,
  );

interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: ReactNode;
  error?: string;
  hint?: ReactNode;
  suffix?: ReactNode;
  shellClassName?: string;
}
export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField(
  { label, error, hint, suffix, required, id, className, shellClassName, ...rest },
  ref,
) {
  const auto = useId();
  const fieldId = id ?? auto;
  return (
    <FieldShell label={label} required={required} error={error} hint={hint} htmlFor={fieldId} className={shellClassName}>
      <div className="relative">
        <input
          ref={ref}
          id={fieldId}
          aria-invalid={!!error}
          className={inputClass(!!error, cn(suffix ? 'pe-14' : '', className))}
          {...rest}
        />
        {suffix && (
          <span className="pointer-events-none absolute inset-y-0 end-4 flex items-center text-sm text-graphite">{suffix}</span>
        )}
      </div>
    </FieldShell>
  );
});

interface TextAreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: ReactNode;
  error?: string;
  hint?: ReactNode;
}
export function TextArea({ label, error, hint, required, id, className, ...rest }: TextAreaProps) {
  const auto = useId();
  const fieldId = id ?? auto;
  return (
    <FieldShell label={label} required={required} error={error} hint={hint} htmlFor={fieldId}>
      <textarea
        id={fieldId}
        aria-invalid={!!error}
        className={cn(inputClass(!!error), 'h-auto min-h-28 resize-y py-3 font-normal', className)}
        {...rest}
      />
    </FieldShell>
  );
}

interface SelectFieldProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: ReactNode;
  options: { value: string; label: string }[];
  compact?: boolean;
}
/** Dropdown in the home-page search style (border #b9b9b9, height 48) */
export function SelectField({ label, options, id, className, compact = true, ...rest }: SelectFieldProps) {
  const auto = useId();
  const fieldId = id ?? auto;
  return (
    <div className="flex flex-col gap-[7px]">
      {label && (
        <label htmlFor={fieldId} className="text-sm text-ink">
          {label}
        </label>
      )}
      <div className="relative">
        <select
          id={fieldId}
          className={cn(
            'w-full appearance-none rounded-[6px] border border-silver bg-white px-4 pe-10 text-base font-semibold text-graphite outline-none focus:border-brand',
            compact ? 'h-12' : 'h-14 rounded-[8px] border-graphite text-charcoal',
            className,
          )}
          {...rest}
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <Chevron className="pointer-events-none absolute end-4 top-1/2 -translate-y-1/2 text-graphite" />
      </div>
    </div>
  );
}

export function Chevron({ className, up = false }: { className?: string; up?: boolean }) {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden className={cn(up && 'rotate-180', 'transition-transform', className)}>
      <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Checkbox({
  checked,
  onChange,
  children,
  className,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cn('flex cursor-pointer items-start gap-3 text-sm', className)}>
      <input type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span
        className={cn(
          'mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-[4px] border-[1.5px] border-graphite bg-white transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-brand',
          checked && 'border-charcoal bg-charcoal',
        )}
      >
        {checked && (
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden>
            <path d="M5 12.5l4.5 4.5L19 7" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </span>
      <span className="text-ink">{children}</span>
    </label>
  );
}

/** Radio option inside a box (Yes/No — choose from the list / manual entry) */
export function RadioCard({
  checked,
  onSelect,
  children,
  className,
  name,
}: {
  checked: boolean;
  onSelect: () => void;
  children: ReactNode;
  className?: string;
  name?: string;
}) {
  return (
    <label
      className={cn(
        'flex h-[46px] cursor-pointer items-center justify-center gap-[7px] rounded-[8px] border px-4 text-base font-semibold transition-colors',
        checked ? 'border-charcoal bg-neutral text-ink' : 'border-silver bg-white text-ink hover:border-graphite',
        className,
      )}
    >
      <input type="radio" name={name} className="sr-only" checked={checked} onChange={onSelect} />
      <span
        className={cn(
          'flex size-4 shrink-0 items-center justify-center rounded-full border bg-white',
          checked ? 'border-charcoal' : 'border-graphite',
        )}
      >
        {checked && <span className="size-full rounded-full border-[3px] border-white bg-charcoal" />}
      </span>
      <span>{children}</span>
    </label>
  );
}

/* ================= Misc ================= */
export function Breadcrumb({ items }: { items: { label: string; to?: string }[] }) {
  return (
    <nav aria-label="breadcrumb" className="text-xs text-graphite">
      <ol className="flex flex-wrap items-center gap-2">
        {items.map((it, i) => (
          <li key={i} className="flex items-center gap-2">
            {it.to ? (
              <Link to={it.to} className="hover:text-ink">
                {it.label}
              </Link>
            ) : (
              <span className="text-ink/80">{it.label}</span>
            )}
            {i < items.length - 1 && <span aria-hidden>/</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** Small heading with a red line (e.g. "— Customer service") */
export function Eyebrow({ children, light = false, className }: { children: ReactNode; light?: boolean; className?: string }) {
  return (
    <p className={cn('flex items-center gap-3 text-xs', light ? 'text-white/80' : 'text-graphite', className)}>
      <span className="h-0.5 w-[22px] bg-brand" aria-hidden />
      {children}
    </p>
  );
}

export function Badge({ children, tone = 'accent', className }: { children: ReactNode; tone?: 'accent' | 'neutral' | 'soft'; className?: string }) {
  const tones = {
    accent: 'bg-tint text-brand-dark',
    neutral: 'bg-charcoal text-white',
    soft: 'bg-neutral text-ink',
  };
  return <span className={cn('inline-flex items-center rounded-full px-3 py-0.5 text-xs font-medium', tones[tone], className)}>{children}</span>;
}

export function Loading({ className }: { className?: string }) {
  const { d } = useI18n();
  return (
    <div className={cn('flex items-center justify-center gap-3 py-16 text-sm text-graphite', className)} role="status">
      <span className="size-5 animate-spin rounded-full border-2 border-silver border-t-brand" />
      {d.common.loading}
    </div>
  );
}

export function ErrorState({ onRetry }: { onRetry?: () => void }) {
  const { d } = useI18n();
  return (
    <div className="flex flex-col items-center gap-4 py-16 text-center text-sm text-graphite">
      <p>{d.common.error}</p>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          {d.common.retry}
        </Button>
      )}
    </div>
  );
}

/** Widths the Sitekit backend can resize uploads to (/thumbs/{width}/{path}.webp, generated on first hit). */
const THUMB_WIDTHS = [320, 480, 768] as const;

/** srcset of resized WebP copies for an upload on this site (/storage/...); undefined for anything else. */
function thumbSrcSet(src: string): string | undefined {
  try {
    const url = new URL(src, window.location.href);
    if (url.origin !== window.location.origin) return undefined;
    const match = url.pathname.match(/^\/storage\/(.+\.(?:jpe?g|png|webp))$/i);
    if (!match) return undefined;
    const candidates = THUMB_WIDTHS.map((w) => `${url.origin}/thumbs/${w}/${match[1]}.webp ${w}w`);
    return [...candidates, `${src} 1920w`].join(', ');
  } catch {
    return undefined;
  }
}

type ImgProps = ImgHTMLAttributes<HTMLImageElement> & {
  /** Above-the-fold image (hero / LCP): loads eagerly with high fetch priority */
  priority?: boolean;
};

/**
 * Lazy image with a neutral block when it is missing or fails to load.
 * Pass `sizes` to let the browser pick a resized WebP thumbnail of uploaded images.
 */
export function Img({ src, alt, className, priority, sizes, onError, loading, ...rest }: ImgProps) {
  const [failedSrc, setFailedSrc] = useState<string>();
  const srcSet = useMemo(() => (src && sizes ? thumbSrcSet(src) : undefined), [src, sizes]);
  if (!src || failedSrc === src) return <div className={cn('bg-neutral', className)} aria-hidden />;
  return (
    <img
      src={src}
      srcSet={srcSet}
      sizes={srcSet ? sizes : undefined}
      alt={alt ?? ''}
      loading={priority ? 'eager' : (loading ?? 'lazy')}
      fetchPriority={priority ? 'high' : undefined}
      decoding="async"
      className={className}
      onError={(e) => {
        setFailedSrc(src);
        onError?.(e);
      }}
      {...rest}
    />
  );
}
