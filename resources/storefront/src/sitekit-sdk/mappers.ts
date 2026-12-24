/**
 * Al Araba mapping: Sitekit API shapes → this frontend's types (@/types).
 *
 * The only project-specific file in sitekit-sdk/ (client.ts and types.ts are copied from the core as-is).
 * Pages and components keep their own types; services call SitekitApi and pass results through here.
 */
import ar from '@/i18n/ar';
import en from '@/i18n/en';
import type {
  Article,
  ArticleSection,
  ArticleTag,
  Availability,
  Brand,
  Car,
  CarCategory,
  CarFilters,
  CarImage,
  Faq,
  FuelType,
  Localized,
  Offer,
  OfferTag,
  Paginated,
  Partner,
  SiteSettings,
  Slide,
  Testimonial,
  Transmission,
} from '@/types';
import type {
  SkBlogPost,
  SkBlogPostDetail,
  SkBrand,
  SkCar,
  SkCarDetail,
  SkCarQuery,
  SkContactSubject,
  SkFaq,
  SkFooter,
  SkHeroSlide,
  SkOffer,
  SkPaginated,
  SkPartner,
  SkTestimonial,
} from './types';

/* ---------------------------------------------------------------- helpers */

/**
 * The API already returns text in the requested language (Accept-Language), and every
 * request is re-sent when the language changes, so both keys hold the same string.
 */
export const L = (text?: string | null): Localized => ({ ar: text ?? '', en: text ?? '' });

/** Fixed UI labels in both languages, taken from the dictionaries */
const both = (pick: (dict: typeof ar) => string): Localized => ({ ar: pick(ar), en: pick(en as typeof ar) });

const toNumber = (value: unknown): number => {
  const match = String(value ?? '').replace(/,/g, '').match(/\d+(\.\d+)?/);
  return match ? Number(match[0]) : 0;
};

/** Absolute links to this site become router paths; empty → fallback */
export function toPath(url: string | null | undefined, fallback = '/'): string {
  if (!url) return fallback;
  try {
    const parsed = new URL(url, window.location.origin);
    if (parsed.origin !== window.location.origin) return fallback;
    const base = import.meta.env.BASE_URL.replace(/\/$/, '');
    const path = base && parsed.pathname.startsWith(base) ? parsed.pathname.slice(base.length) || '/' : parsed.pathname;
    return `${path}${parsed.search}`;
  } catch {
    return url.startsWith('/') ? url : fallback;
  }
}

/* ---------------------------------------------------------------- cars */

const CATEGORIES: CarCategory[] = ['suv', 'sedan', 'sport', 'luxury', 'electric', 'crossover', 'compact'];
const LUXURY_MIN_PRICE = 500000;

type SpecEntry = { label?: string; value?: string | number } | string | number | null | undefined;

/** Reads a spec by its key (`specs.seats`) or, for free-form spec lists, by label keywords. */
function spec(car: SkCar, keys: string[], labelKeywords: string[] = []): string | undefined {
  const specs = (car.specs ?? {}) as Record<string, SpecEntry>;
  for (const key of keys) {
    const entry = specs[key];
    if (entry === null || entry === undefined || entry === '') continue;
    return typeof entry === 'object' ? String(entry.value ?? '') : String(entry);
  }
  if (labelKeywords.length === 0) return undefined;
  for (const entry of Object.values(specs)) {
    if (entry && typeof entry === 'object' && 'label' in entry) {
      const label = String(entry.label ?? '').toLowerCase();
      if (labelKeywords.some((k) => label.includes(k))) return String(entry.value ?? '');
    }
  }
  return undefined;
}

function toFuel(value?: string): FuelType {
  const v = (value ?? '').toLowerCase();
  if (/electric|ev|كهرب/.test(v)) return 'electric';
  if (/hybrid|هجين|هايبرد/.test(v)) return 'hybrid';
  if (/diesel|ديزل/.test(v)) return 'diesel';
  return 'petrol';
}

const toTransmission = (value?: string): Transmission => (/manual|يدوي|عادي|عادى/i.test(value ?? '') ? 'manual' : 'automatic');

function toAvailability(status: string | null): Availability {
  if (status === 'reserved') return 'reserved';
  if (status === 'sold' || status === 'out_of_stock') return 'sold';
  return 'available';
}

function toCategory(c: SkCar, fuel: FuelType): CarCategory {
  const slug = (c.type ?? c.category?.slug ?? '').toLowerCase();
  if (CATEGORIES.includes(slug as CarCategory)) return slug as CarCategory;
  if (fuel === 'electric') return 'electric';
  if (slug === 'coupe') return 'sport';
  if (slug === 'hatchback') return 'compact';
  return (c.current_price ?? c.cash_price) >= LUXURY_MIN_PRICE ? 'luxury' : 'sedan';
}

/** "Toyota RAV4" with brand "Toyota" → "RAV4" (the design shows brand and model separately) */
function modelName(c: SkCar): string {
  const brand = c.brand?.name?.trim();
  if (!brand) return c.name;
  const stripped = c.name.replace(new RegExp(`^${brand.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*`, 'i'), '').trim();
  return stripped || c.name;
}

const DEV_HOSTS = ['localhost', '127.0.0.1'];

/**
 * Image URLs saved by seeders on a dev machine (http://localhost/images/offer.png) point nowhere on the live site:
 * keep the path and load it from this site instead.
 */
export function img(url?: string | null): string {
  if (!url) return '';
  try {
    const parsed = new URL(url, window.location.origin);
    if (DEV_HOSTS.includes(parsed.hostname) && parsed.hostname !== window.location.hostname) {
      return `${window.location.origin}${parsed.pathname}${parsed.search}`;
    }
  } catch {
    // not a URL: return as is
  }
  return url;
}

const gallery = (images: string[], label: (n: number) => Localized): CarImage[] =>
  images.map((src, i) => ({ src: img(src), label: label(i + 1), fit: 'cover' as const }));

/** Real brand logos shipped in public/images/brands (file name = slug) */
const BRAND_LOGOS = new Set([
  'aston-martin', 'audi', 'bentley', 'bmw', 'byd', 'cadillac', 'changan', 'chery', 'chevrolet', 'chrysler', 'dodge',
  'dongfeng', 'exeed', 'ferrari', 'ford', 'geely', 'genesis', 'gmc', 'great-wall', 'haval', 'honda', 'hongqi', 'hyundai',
  'infiniti', 'isuzu', 'jac', 'jaguar', 'jeep', 'jetour', 'kia', 'lamborghini', 'land-rover', 'lexus', 'lincoln',
  'mercedes-benz', 'tesla', 'toyota',
]);

/** Arabic names and spelling variants → logo file */
const BRAND_ALIASES: Record<string, string> = {
  mercedes: 'mercedes-benz', 'مرسيدس': 'mercedes-benz', 'مرسيدس-بنز': 'mercedes-benz', 'تويوتا': 'toyota', 'هيونداي': 'hyundai',
  'هونداي': 'hyundai', 'كيا': 'kia', 'بي-إم-دبليو': 'bmw', 'تسلا': 'tesla', 'فورد': 'ford', 'شيفروليه': 'chevrolet',
  'جي-إم-سي': 'gmc', 'هوندا': 'honda', 'لكزس': 'lexus', 'جيتور': 'jetour', 'جيلي': 'geely', 'شيري': 'chery',
  'شانجان': 'changan', 'هافال': 'haval', 'جينيسيس': 'genesis', 'جيب': 'jeep', 'دودج': 'dodge', 'كاديلاك': 'cadillac',
  'إيسوزو': 'isuzu', 'ايسوزو': 'isuzu', 'أودي': 'audi', 'اودي': 'audi', 'لاند-روفر': 'land-rover', 'لينكولن': 'lincoln',
  'إنفينيتي': 'infiniti', 'انفينيتي': 'infiniti', 'بي-واي-دي': 'byd', 'هونشي': 'hongqi', 'اكسيد': 'exeed', 'جاك': 'jac',
  'landrover': 'land-rover', 'greatwall': 'great-wall', 'astonmartin': 'aston-martin',
};

const brandKey = (text?: string | null) => (text ?? '').trim().toLowerCase().replace(/\s+/g, '-');

/** Built-in logo for a brand, matched by slug, then by name */
function builtInBrandLogo(b: SkBrand): string | undefined {
  for (const key of [brandKey(b.slug), brandKey(b.name)]) {
    const file = BRAND_LOGOS.has(key) ? key : BRAND_ALIASES[key];
    if (file) return `${import.meta.env.BASE_URL}images/brands/${file}.webp`;
  }
  return undefined;
}

/** A logo uploaded from the dashboard (/storage/...) wins; seeded placeholders and broken absolute URLs give way to the built-in one */
export const toBrand = (b: SkBrand): Brand => {
  const uploaded = b.logo && /\/storage\//.test(b.logo) ? b.logo : undefined;
  return { id: b.id, slug: b.slug, name: b.name, logo: img(uploaded ?? builtInBrandLogo(b) ?? b.logo) };
};

export function toCar(c: SkCar | SkCarDetail): Car {
  const detail = c as Partial<SkCarDetail>;
  const fuel = toFuel(spec(c, ['fuel', 'fuel_type'], ['وقود', 'fuel']));
  const category = toCategory(c, fuel);
  const exterior = detail.exterior_images?.length ? detail.exterior_images : (detail.images ?? []);
  const interior = detail.interior_images ?? [];

  return {
    id: c.id,
    slug: c.slug,
    brand: c.brand ? toBrand(c.brand) : { id: 0, slug: '', name: '', logo: '' },
    model: modelName(c),
    year: Number(c.year) || new Date().getFullYear(),
    category,
    categoryLabel: c.category?.name ? L(c.category.name) : both((d) => d.enums.category[category]),
    fuel,
    seats: toNumber(spec(c, ['seats'], ['مقاعد', 'seat'])) || 5,
    transmission: toTransmission(spec(c, ['transmission', 'gearbox'], ['ناقل', 'transmission', 'gear'])),
    engine: spec(c, ['engine'], ['محرك', 'engine']) ?? '',
    horsepower: toNumber(spec(c, ['hp', 'horsepower'], ['حصان', 'horse', 'قوة'])),
    price: c.current_price ?? c.cash_price,
    monthly: c.min_installment ?? 0,
    availability: toAvailability(c.availability_status),
    isFeatured: c.is_featured,
    image: img(c.main_image || c.thumbnail),
    gallery: {
      exterior: gallery(exterior, (n) => both((d) => `${d.car.exterior} ${n}`)),
      interior: gallery(interior, (n) => both((d) => `${d.car.interior} ${n}`)),
    },
    cabinHighlights: (detail.specifications ?? []).map((s) => L(s.name)),
    cabinImage: interior[0],
    features: [...(detail.features_list ?? []), ...(detail.safety_features ?? [])].map((f) => L(f.name)),
    colors: (c.colors ?? [])
      .filter((col) => col.hex || col.name)
      .map((col, i) => ({ key: col.name || col.hex || `color-${i}`, name: L(col.name ?? col.hex ?? ''), hex: col.hex || '#1e1e1e' })),
    createdAt: '',
  };
}

export function toPaginated<S, T>(page: SkPaginated<S>, map: (item: S) => T): Paginated<T> {
  return {
    data: page.data.map(map),
    meta: { current_page: page.meta.current_page, last_page: page.meta.last_page, per_page: page.meta.per_page, total: page.meta.total },
  };
}

/** The design's filters → Sitekit `/cars` query */
export function toCarQuery(f: CarFilters, perPage: number): SkCarQuery {
  const query: SkCarQuery = { page: f.page ?? 1, per_page: perPage };
  if (f.q?.trim()) query.search = f.q.trim();
  if (f.brand) query.brands = [f.brand];
  if (f.fuel) query.fuel = f.fuel;
  if (f.category === 'luxury') query.min_price = LUXURY_MIN_PRICE;
  else if (f.category === 'electric') query.fuel = 'electric';
  else if (f.category) query.type = f.category;
  // The installment follows the price, so "lowest installment" sorts by price.
  query.sort = f.sort === 'price_desc' ? 'price_desc' : f.sort === 'price_asc' || f.sort === 'monthly_asc' ? 'price_asc' : 'latest';
  return query;
}

/* ---------------------------------------------------------------- content */

/** A slide without a title is a designed banner (text baked into the image); its description is the alt text */
export const toSlide = (s: SkHeroSlide): Slide => {
  const rawHref = toPath(s.button_url, '/cars');
  const href = rawHref === '/calculator' ? '/finance-calculator' : rawHref;

  return {
    id: s.id,
    title: L(s.title || s.description),
    subtitle: L(s.subtitle || s.description),
    image: img(s.image_desktop || s.image),
    mobileImage: img(s.image_mobile) || undefined,
    isBanner: !s.title?.trim(),
    cta: { label: s.button_text ? L(s.button_text) : both((d) => d.common.viewAllCars), href },
  };
};

const OFFER_TAGS: OfferTag[] = ['finance', 'model', 'cash'];

export function toOffer(o: SkOffer, featured: boolean): Offer {
  return {
    id: o.id,
    slug: String(o.id),
    title: L(o.title),
    subtitle: L(o.description),
    description: L(o.description),
    tag: OFFER_TAGS.includes(o.tag as OfferTag) ? (o.tag as OfferTag) : 'model',
    image: img(o.image || o.cars?.[0]?.main_image) || `${import.meta.env.BASE_URL}images/banners/promo-portrait.webp`,
    imageFit: o.image ? 'cover' : 'contain',
    endsAt: o.ends_at ?? undefined,
    badge: o.discount_percent ? L(`-${Math.round(o.discount_percent)}%`) : undefined,
    isFeatured: featured,
    carSlug: o.cars?.[0]?.slug,
  };
}

const ARTICLE_TAGS: ArticleTag[] = ['popular', 'exclusive', 'new', 'limited'];

export function toArticle(p: SkBlogPost, featured = false): Article {
  return {
    id: p.id,
    slug: p.slug,
    title: L(p.title),
    excerpt: L(p.excerpt),
    category: L(p.categories?.[0]?.name),
    tags: ARTICLE_TAGS.includes(p.tag as ArticleTag) ? [p.tag as ArticleTag] : [],
    image: img(p.thumbnail),
    publishedAt: p.published_at ?? '',
    readMinutes: Math.max(1, p.reading_time ?? 1),
    isFeatured: featured,
    sections: [],
  };
}

/**
 * The post body is HTML from the admin editor. The design shows numbered sections:
 * every <h2>/<h3> starts a section; paragraphs and list items become its paragraphs.
 */
function toSections(html: string, fallbackTitle: string): ArticleSection[] {
  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html');
  const root = doc.body.firstElementChild as HTMLElement;
  const sections: { title: string; paragraphs: string[] }[] = [];
  let current: { title: string; paragraphs: string[] } | null = null;

  for (const node of Array.from(root.childNodes)) {
    if (node instanceof HTMLElement && /^H[1-4]$/.test(node.tagName)) {
      if (current) sections.push(current);
      current = { title: node.textContent?.trim() ?? '', paragraphs: [] };
      continue;
    }
    const items = node instanceof HTMLElement && /^(UL|OL)$/.test(node.tagName) ? Array.from(node.querySelectorAll('li')) : [node];
    for (const item of items) {
      const text = item.textContent?.trim();
      if (!text) continue;
      current ??= { title: fallbackTitle, paragraphs: [] };
      text.split(/\n{2,}/).forEach((part) => current!.paragraphs.push(part.trim()));
    }
  }
  if (current) sections.push(current);

  return sections.map((s, i) => ({ number: String(i + 1).padStart(2, '0'), title: L(s.title), paragraphs: s.paragraphs.map((p) => L(p)) }));
}

export function toArticleDetail(p: SkBlogPostDetail): Article {
  return {
    ...toArticle(p),
    sections: toSections(p.content ?? '', p.title),
    related: (p.related_posts ?? []).map((r) => toArticle(r)),
  };
}

export const toFaq = (f: SkFaq): Faq => ({ id: f.id, question: L(f.question), answer: L(f.answer) });

export const toTestimonial = (t: SkTestimonial): Testimonial => ({ id: t.id, quote: L(t.content), name: L(t.name), role: L(t.title) });

export const toPartner = (p: SkPartner): Partner => ({ id: p.id, name: p.name, logo: img(p.logo) });

/** Branch as stored in the admin (Settings → Branches) */
interface SkBranch {
  city?: string;
  name?: string;
  address?: string;
  phone?: string;
  working_hours?: string;
  map_link?: string;
}

/**
 * Working hours are free text in the admin, one line per row: "Saturday – Thursday: 9 AM – 10 PM".
 * Text before the first ":" (or "|") is the days; the rest is the time.
 */
function toHours(text?: string): SiteSettings['hours'] {
  return (text ?? '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const match = line.match(/^([^:|]+)[:|](.+)$/);
      return match ? { days: L(match[1].trim()), time: L(match[2].trim()) } : { days: L(''), time: L(line) };
    });
}

export function toSettings(f: SkFooter & { about_branches?: SkBranch[] }): SiteSettings {
  const branch = f.about_branches?.[0] ?? {};
  return {
    phone: f.contact?.phone || branch.phone || '',
    email: f.contact?.email ?? '',
    whatsapp: (f.contact?.whatsapp || f.contact?.phone || '').replace(/\D/g, '').replace(/^0/, '966'),
    address: L([branch.city, branch.name].filter(Boolean).join(' — ') || f.contact?.address),
    addressLine: L(branch.address || f.contact?.address),
    mapUrl: branch.map_link ?? '',
    hours: toHours(branch.working_hours),
  };
}

/* ---------------------------------------------------------------- forms */

/** Contact page subjects, in the same order as `d.contact.subjects` */
const CONTACT_SUBJECTS: SkContactSubject[] = ['general_inquiry', 'financing_request', 'other', 'car_booking', 'car_import', 'complaint', 'other'];

export const toContactSubject = (index: number): SkContactSubject => CONTACT_SUBJECTS[index] ?? 'general_inquiry';

/** Terms the calculator API accepts; snap to the nearest */
export const toPeriodMonths = (months: number): number =>
  [12, 24, 36, 48, 60, 72, 84].reduce((best, m) => (Math.abs(m - months) < Math.abs(best - months) ? m : best), 60);
