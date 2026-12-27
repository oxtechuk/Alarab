import { cached, isNotFound, mockDelay, USE_MOCK } from './http';
import { SitekitApi } from '@/sitekit-sdk/client';
import { toArticle, toArticleDetail, toFaq, toOffer, toPartner, toSettings, toSlide, toTestimonial } from '@/sitekit-sdk/mappers';
import type { Article, CustomerVideo, Faq, Offer, Partner, SiteSettings, Slide, Testimonial } from '@/types';

/**
 * Site content → Sitekit `/api/v1/store` (everything is edited from the admin dashboard):
 *   slides       GET /home → hero_slides         (Content → Hero slides)
 *   offers       GET /offers                     (Catalog → Offers; the first active offer is the featured one)
 *   articles     GET /blog, /blog/{slug}         (Content → Blog)
 *   faqs, testimonials, partners                 GET /faqs, /testimonials, /partners
 *   settings     GET /settings/footer            (Settings → contact + first branch: address, map link, working hours)
 */

const mock = () => import('@/data/mock/content');

const BANNERS = `${import.meta.env.BASE_URL}images/banners`;

/** Designed banners shipped with the storefront: wide 1920x720 for desktop, 1920x1080 for mobile */
const BUILT_IN_SLIDES: Slide[] = [
  {
    id: -1,
    title: { ar: 'سيارتك اللي تتمناها.. تلقاها عندنا!', en: 'Find the car you dream of with us' },
    subtitle: { ar: '', en: '' },
    image: `${BANNERS}/hero-najdi-desktop.webp`,
    mobileImage: `${BANNERS}/banner-najdi-16x9.webp`,
    isBanner: true,
    cta: { label: { ar: 'اكتشف سياراتنا', en: 'Explore cars' }, href: '/cars' },
  },
  {
    id: -2,
    title: { ar: 'امتلك سيارتك.. تمويل يصل إلى 60 شهراً', en: 'Own your car with financing up to 60 months' },
    subtitle: { ar: '', en: '' },
    image: `${BANNERS}/hero-red-sky-desktop.webp`,
    mobileImage: `${BANNERS}/banner-red-sky-16x9.webp`,
    isBanner: true,
    cta: { label: { ar: 'اختر سيارتك الآن', en: 'Choose your car' }, href: '/finance-calculator' },
  },
  {
    id: -3,
    title: { ar: 'خيارات أكثر.. وسيارتك أقرب!', en: 'More choices, closer to your next car' },
    subtitle: { ar: '', en: '' },
    image: `${BANNERS}/hero-rock-desktop.webp`,
    mobileImage: `${BANNERS}/banner-rock-16x9.webp`,
    isBanner: true,
    cta: { label: { ar: 'تصفح السيارات', en: 'Browse cars' }, href: '/cars' },
  },
];

const isValidSlide = (s: Slide): boolean =>
  Boolean(s.image && !/https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?/i.test(s.image));

export async function getSlides(): Promise<Slide[]> {
  if (USE_MOCK) return mockDelay([...BUILT_IN_SLIDES, ...(await mock()).slides]);
  return cached('home:slides', async () => {
    try {
      const apiSlides = ((await SitekitApi.home()).hero_slides ?? []).map(toSlide).filter(isValidSlide);
      return [...BUILT_IN_SLIDES, ...apiSlides];
    } catch {
      return BUILT_IN_SLIDES;
    }
  });
}

export async function getOffers(): Promise<Offer[]> {
  if (USE_MOCK) return mockDelay((await mock()).offers);
  return cached('offers', async () => (await SitekitApi.offers({ per_page: 30 })).data.map((o, i) => toOffer(o, i === 0)));
}

export async function getArticles(): Promise<Article[]> {
  if (USE_MOCK) return mockDelay((await mock()).articles);
  return cached('blog', async () => (await SitekitApi.blog({ per_page: 50 })).data.map((p, i) => toArticle(p, i === 0)));
}

export async function getArticle(slug: string): Promise<Article | null> {
  if (USE_MOCK) return mockDelay((await mock()).articles.find((a) => a.slug === slug) ?? null);
  return cached(`blog:${slug}`, async () => {
    try {
      return toArticleDetail(await SitekitApi.blogPost(slug));
    } catch (e) {
      if (isNotFound(e)) return null;
      throw e;
    }
  });
}

export async function getFaqs(): Promise<Faq[]> {
  if (USE_MOCK) return mockDelay((await mock()).faqs);
  return cached('faqs', async () => (await SitekitApi.faqs()).map(toFaq));
}

export async function getTestimonials(): Promise<Testimonial[]> {
  if (USE_MOCK) return mockDelay((await mock()).testimonials);
  return cached('testimonials', async () => (await SitekitApi.testimonials()).map(toTestimonial));
}

/**
 * Customer videos have no store endpoint in Sitekit yet (docs/ALARABA_PLAN.md §5).
 * Until then the section stays hidden in real mode.
 */
export async function getCustomerVideos(): Promise<CustomerVideo[]> {
  if (USE_MOCK) return mockDelay((await mock()).customerVideos);
  return [];
}

export async function getPartners(): Promise<Partner[]> {
  if (USE_MOCK) return mockDelay((await mock()).partners);
  return cached('partners', async () => (await SitekitApi.partners()).map(toPartner));
}

export async function getSettings(): Promise<SiteSettings> {
  if (USE_MOCK) return mockDelay((await mock()).settings);
  return cached('settings', async () => toSettings(await SitekitApi.footer()));
}
