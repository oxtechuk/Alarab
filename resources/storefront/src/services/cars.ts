import { cached, isNotFound, mockDelay, USE_MOCK } from './http';
import { SitekitApi } from '@/sitekit-sdk/client';
import { toBrand, toCar, toCarQuery, toPaginated } from '@/sitekit-sdk/mappers';
import type { Brand, Car, CarFilters, Paginated } from '@/types';

/**
 * Cars → Sitekit `/api/v1/store`:
 *   getCars        GET /cars?search=&brands[]=&type=&fuel=&sort=&page=&per_page=
 *   getFeaturedCars GET /home → featured_cars
 *   getCar         GET /cars/{slug}
 *   searchCars     GET /cars/search?q=   (car pickers: calculator, compare, custom request)
 *   getBrands      GET /brands
 */

const mock = () => import('@/data/mock/cars');

function applyMockFilters(list: Car[], f: CarFilters): Car[] {
  let out = [...list];
  if (f.q) {
    const q = f.q.trim().toLowerCase();
    out = out.filter((c) => `${c.brand.name} ${c.model} ${c.year}`.toLowerCase().includes(q));
  }
  if (f.brand) out = out.filter((c) => c.brand.slug === f.brand);
  if (f.category) out = out.filter((c) => c.category === f.category || (f.category === 'luxury' && c.price >= 500000));
  if (f.fuel) out = out.filter((c) => c.fuel === f.fuel);
  switch (f.sort) {
    case 'price_asc':
      return out.sort((a, b) => a.price - b.price);
    case 'price_desc':
      return out.sort((a, b) => b.price - a.price);
    case 'monthly_asc':
      return out.sort((a, b) => a.monthly - b.monthly);
    default:
      return out.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
}

export async function getCars(filters: CarFilters = {}): Promise<Paginated<Car>> {
  const perPage = filters.perPage ?? 9;
  const page = filters.page ?? 1;
  if (USE_MOCK) {
    const all = applyMockFilters((await mock()).cars, filters);
    return mockDelay({
      data: all.slice((page - 1) * perPage, page * perPage),
      meta: { current_page: page, last_page: Math.max(1, Math.ceil(all.length / perPage)), per_page: perPage, total: all.length },
    });
  }
  const query = toCarQuery(filters, perPage);
  return cached(`cars:${JSON.stringify(query)}`, async () => toPaginated(await SitekitApi.cars(query), toCar));
}

export async function getFeaturedCars(): Promise<Car[]> {
  if (USE_MOCK) {
    const { cars } = await mock();
    return mockDelay(cars.filter((c) => ['toyota-rav4', 'bmw-x1', 'tesla-model-y'].includes(c.slug)));
  }
  return cached('home:featured', async () => {
    const featured = (await SitekitApi.home()).featured_cars ?? [];
    if (featured.length) return featured.map(toCar);
    // No car is marked as featured yet: show the latest ones instead of an empty section.
    return (await getCars({ perPage: 6 })).data;
  });
}

export async function getCar(slug: string): Promise<Car | null> {
  if (!slug) return null;
  if (USE_MOCK) return mockDelay((await mock()).cars.find((c) => c.slug === slug) ?? null);
  return cached(`car:${slug}`, async () => {
    try {
      return toCar(await SitekitApi.car(slug));
    } catch (e) {
      if (isNotFound(e)) return null;
      throw e;
    }
  });
}

/** Car picker: the newest cars before the visitor types, matching cars after (min. 2 letters) */
export async function searchCars(term: string): Promise<Car[]> {
  const q = term.trim();
  if (USE_MOCK) return mockDelay(applyMockFilters((await mock()).cars, { q }).slice(0, 12));
  if (q.length < 2) return (await getCars({ perPage: 12 })).data;
  return cached(`search:${q}`, async () => (await SitekitApi.searchCars(q)).map(toCar));
}

/** Cars of one brand (home search → "model" dropdown) */
export async function getBrandCars(brandSlug: string): Promise<Car[]> {
  if (!brandSlug) return [];
  return (await getCars({ brand: brandSlug, perPage: 50 })).data;
}

export async function getBrands(): Promise<Brand[]> {
  if (USE_MOCK) return mockDelay((await mock()).brands);
  return cached('brands', async () => (await SitekitApi.brands()).map(toBrand));
}
