import { extendTailwindMerge } from 'tailwind-merge';

/** Teach tailwind-merge the design's custom text sizes so it doesn't mistake them for colors */
const twMerge = extendTailwindMerge({ extend: { theme: { text: ['display', 'h1', 'h2', 'h3', 'lead'] } } });

/** Numbers in Latin digits with thousands separators, as in the design */
export const formatNumber = (n: number) => Math.round(n).toLocaleString('en-US');

export const pad2 = (n: number) => String(Math.max(0, n)).padStart(2, '0');

export function formatDate(iso: string, lang: 'ar' | 'en') {
  const d = new Date(iso);
  return d.toLocaleDateString(lang === 'ar' ? 'ar-SA-u-ca-gregory-nu-arab' : 'en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

/** Saudi mobile number: 05XXXXXXXX */
export const isSaudiMobile = (v: string) => /^05\d{8}$/.test(v.replace(/\s|-/g, ''));
export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

/** Keeps digits only and turns Arabic digits into Latin */
export function toLatinDigits(v: string) {
  return v.replace(/[٠-٩]/g, (c) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(c)));
}
export const digitsOnly = (v: string) => toLatinDigits(v).replace(/\D/g, '');

/** Merges Tailwind classes; the later one wins on conflict */
export const cn = (...c: (string | false | null | undefined)[]) => twMerge(c.filter(Boolean).join(' '));
