/**
 * Data types — written to match what the Laravel API returns later.
 * Any translatable text is stored as { ar, en }.
 */
export type Lang = 'ar' | 'en';
export type Localized = { ar: string; en: string };

export type CarCategory = 'suv' | 'sedan' | 'sport' | 'luxury' | 'electric' | 'crossover' | 'compact';
export type FuelType = 'petrol' | 'diesel' | 'hybrid' | 'electric';
export type Transmission = 'automatic' | 'manual';
export type Availability = 'available' | 'reserved' | 'sold';

export interface Brand {
  id: number;
  slug: string;
  name: string;
  logo: string;
}

export interface CarImage {
  src: string;
  label: Localized;
  /** contain = background-removed image, cover = full photo. Default contain */
  fit?: 'contain' | 'cover';
}

export interface CarColor {
  key: string;
  name: Localized;
  hex: string;
}

export interface Car {
  id: number;
  slug: string;
  brand: Brand;
  model: string;
  year: number;
  category: CarCategory;
  /** Category label as it appears on the card (e.g. "Crossover", "Compact car") */
  categoryLabel: Localized;
  fuel: FuelType;
  seats: number;
  transmission: Transmission;
  engine: string;
  horsepower: number;
  price: number;
  monthly: number;
  availability: Availability;
  isFeatured?: boolean;
  /** Main image (background removed) */
  image: string;
  /** Large showcase image (banners) */
  heroImage?: string;
  gallery: { exterior: CarImage[]; interior: CarImage[] };
  /** Interior highlights */
  cabinHighlights: Localized[];
  cabinImage?: string;
  features: Localized[];
  colors: CarColor[];
  createdAt: string;
}

export interface CarFilters {
  q?: string;
  brand?: string;
  category?: CarCategory | '';
  fuel?: FuelType | '';
  model?: string;
  sort?: 'newest' | 'price_asc' | 'price_desc' | 'monthly_asc';
  page?: number;
  perPage?: number;
}

export interface Paginated<T> {
  data: T[];
  meta: { current_page: number; last_page: number; per_page: number; total: number };
}

export interface Slide {
  id: number;
  title: Localized;
  subtitle: Localized;
  image: string;
  /** Optional portrait image shown on small screens */
  mobileImage?: string;
  /** A finished design with its text baked in: shown as-is, without the text overlay */
  isBanner?: boolean;
  cta: { label: Localized; href: string };
}

export type OfferTag = 'finance' | 'model' | 'cash';
export interface Offer {
  id: number;
  slug: string;
  title: Localized;
  subtitle: Localized;
  description: Localized;
  tag: OfferTag;
  image: string;
  imageFit?: 'cover' | 'contain';
  endsAt?: string;
  badge?: Localized;
  isFeatured?: boolean;
  carSlug?: string;
}

export type ArticleTag = 'popular' | 'exclusive' | 'new' | 'limited';
export interface ArticleSection {
  number: string;
  title: Localized;
  /** Either paragraphs or a list of items with title + subtitle */
  paragraphs?: Localized[];
  items?: { title: Localized; subtitle: Localized }[];
}
export interface Article {
  id: number;
  slug: string;
  title: Localized;
  excerpt: Localized;
  category: Localized;
  tags: ArticleTag[];
  image: string;
  publishedAt: string;
  readMinutes: number;
  isFeatured?: boolean;
  sections: ArticleSection[];
  note?: { title: Localized; body: Localized };
  /** Related articles chosen by the API (same category) */
  related?: Article[];
}

export interface Faq {
  id: number;
  question: Localized;
  answer: Localized;
}

export interface Testimonial {
  id: number;
  quote: Localized;
  name: Localized;
  role: Localized;
}

export interface CustomerVideo {
  id: number;
  poster: string;
  src?: string;
  title: Localized;
}

export interface Partner {
  id: number;
  name: string;
  logo: string;
}

export interface SiteSettings {
  phone: string;
  email: string;
  whatsapp: string;
  address: Localized;
  addressLine: Localized;
  mapUrl: string;
  hours: { days: Localized; time: Localized }[];
}

/* ===== Lead payloads sent to Laravel / the CRM ===== */
export interface LeadContact {
  full_name: string;
  phone: string;
  city: string;
  consent: boolean;
}

export interface FinanceLeadPayload extends LeadContact {
  source: 'finance_calculator';
  car_id: number;
  color: string;
  monthly_salary: number;
  monthly_obligations: number;
  has_personal_loan: boolean;
  has_mortgage: boolean;
  down_payment: number;
  term_months: number;
  estimated_monthly: number;
}

export interface CustomRequestPayload extends LeadContact {
  source: 'custom_request';
  car_mode: 'catalog' | 'manual';
  car_id?: number;
  car_name?: string;
  monthly_salary: number;
  monthly_obligations: number;
  has_personal_loan: boolean;
  has_mortgage: boolean;
}

export interface ContactPayload {
  source: 'contact_form';
  full_name: string;
  phone: string;
  email?: string;
  /** Index in `d.contact.subjects` (mapped to the CRM subject key) */
  subject: number;
  message: string;
  consent: boolean;
}

export interface LeadResponse {
  id: string;
  status: 'received';
}
