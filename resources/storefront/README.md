# Al Araba Al Mawthouqa — Frontend

React 19 + Vite + TypeScript + Tailwind v4. Arabic (RTL) / English (LTR).

## Run

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # output in dist/
npm run typecheck
```

## Demo data vs. Laravel API

Copy `.env.example` to `.env`:

| Variable | Meaning |
|---|---|
| `VITE_USE_MOCK` | `true` = demo data from `src/data/mock`, `false` = real API |
| `VITE_API_URL` | API base URL (default `/api`) |
| `VITE_API_PROXY` | Laravel address for the dev proxy, e.g. `http://localhost:8000` |

All API calls live in `src/services/*`. Each function documents its Laravel endpoint.
The `Accept-Language` header carries the current language (`ar`/`en`).

### Read endpoints (GET)

| Endpoint | Returns |
|---|---|
| `/cars?q=&brand=&fuel=&category=&model=&sort=&page=&per_page=` | `Paginated<Car>` |
| `/cars/featured` | `Car[]` |
| `/cars/{slug}` | `Car` |
| `/brands` | `Brand[]` |
| `/slides`, `/offers`, `/articles`, `/articles/{slug}`, `/faqs`, `/testimonials`, `/customer-videos`, `/partners`, `/settings` | see `src/types/index.ts` |

Translatable fields use `{ "ar": "...", "en": "..." }` (`Localized`).

### Leads → CRM (POST)

| Endpoint | Payload type | Sent from |
|---|---|---|
| `/leads/interest` | `LeadContact` | Step 1 of calculator / custom request |
| `/leads/finance` | `FinanceLeadPayload` | Finance calculator |
| `/leads/custom-request` | `CustomRequestPayload` | Custom request |
| `/leads/contact` | `ContactPayload` | Contact page |

Each returns `LeadResponse` `{ id, status }`.

## Structure

```
src/
  components/  layout, ui, cars, steps
  pages/       one file per route (lazy loaded)
  services/    API layer (mock switch)
  data/mock/   demo data
  i18n/        ar.ts / en.ts dictionaries + provider
  lib/         formatting, finance math (4.5% annual, declining balance)
  types/       shared types = API contract
public/images  assets exported from Figma (WebP)
```
