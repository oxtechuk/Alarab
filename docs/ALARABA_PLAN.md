# العربية الموثوقة (AlarabaAuto) — خطة ربط الفرونت بـ Sitekit / CRM

> المشروع: `C:\wamp64\www\AlarabaAuto` = عميل Sitekit (نسخة من Tameed `v1.2.0` بنفس تاريخ git).
> الفرونت: `resources/storefront` (منسوخ من `C:\wamp64\www\Alaraba`: React 19 + Vite 8 + Tailwind 4).
> المرجع العام للطريقة: `docs/STOREFRONT_INTEGRATION.md` (نفس طريقة noauf).

---

## 0. اللي اتعمل

| البند | الحالة |
|---|---|
| clone من Tameed `v1.2.0` → branch `main`، والـ remote `upstream` = `oxtechuk/Tameed` | ✅ |
| الفرونت في `resources/storefront` (من غير `node_modules` و`dist`) | ✅ |
| `src/sitekit-sdk/{client,types}.ts` اتنسخوا من النواة (ثابتين، متتعدّلش) | ✅ |
| `.env`: `DB_DATABASE=alaraba_auto`، `SITEKIT_STOREFRONT_PATH=resources/storefront`، `SITEKIT_STOREFRONT_ENABLED=true` | ✅ |
| `resources/storefront/.env.production`: `VITE_USE_MOCK=false`، `VITE_API_URL=/api/v1/store`، `VITE_BASE=/storefront/` | ✅ |
| ريبو GitHub للعميل (`origin`) + Secrets الـ Actions | ⏳ محتاج موافقة |
| **المراحل 2–6 (2026-12-16):** `mappers.ts`، والـ services حقيقية، وشيل `getAllCars`، والحاسبة الحقيقية، والـ skeletons | ✅ |
| قاعدة `alaraba_auto` على MySQL | ⏳ WAMP كان واقف. أول ما يشتغل: `php artisan migrate --seed` |

### اتجرّب فعلياً (SQLite مؤقت + `php artisan serve`)
- **Laravel بيقدّم العربية:** على `/`. عنوان صفحة السيارة جاي من الداتابيز، والسيارة اللي مش موجودة بترجّع 404 حقيقي.
- **الـ API:** السيارات، والتفاصيل، والبحث، والبنوك، و`/calculate` (قسط 718 بنسبة 3.8%، وده نفس حساب المتصفح)، والعروض، والمقالات.
- **الفورمز:** الخطوة 1 والطلب النهائي اتدمجوا في **Booking واحد** (purchase + السيارة + القسط + البنك + `utm_source`). التواصل والاستيراد بيعملوا Leads.
- **الـ build:** الـ production مفيهوش أي داتا mock. الـ demo (`npm run build:demo`) لسه شغّال بالـ mock.

### ملاحظات من التنفيذ
- **`sitekit-sdk` (`client.ts` و`types.ts`):** اتاخدوا من **NoafAuto** مش من النواة، لأن نسخة النواة `v1.2.0` أقدم (ناقصها `searchCars` و`SkHeroSlide` و`offer.cars`). **محتاجين يترفعوا للنواة.**
- **البنك المرجعي:** أول بنك نشط حسب الترتيب في الأدمن (الحاسبة → البنوك)، وده نفس افتراض السيرفر. الحاسبة مفيهاش اختيار بنك.
- **الكاش:** `services/http.ts` فيه `cached()` لمدة 5 دقايق لكل لغة، ومنع تكرار الطلبات. `useAsync` بيعيد التحميل مع تغيير اللغة. مفيش dependency جديدة.
- **فولدرات `storage/framework/{views,cache,sessions}`:** مش موجودة بعد الـ clone، ولازم تتعمل (اتعملت محلياً).

## 1. التحديثات من النسخة الأصل

```bash
git fetch upstream --tags
git merge v1.3.0          # أو أوتوماتيك من sitekit-update.yml بعد ربط GitHub
```
**القاعدة:** أي تعديل يخص العربية يبقى في `resources/storefront/**` أو في ملفات جديدة (seeders وdocs خاصة بالعميل).
**ممنوع تعديل ملفات النواة هنا.** لو فيه حاجة ناقصة في الـ API، بتتعمل في Tameed، وتطلع في release، وبعدها تتعمل لها merge هنا.

## 2. شيل الفرونت القديم

| الفرونت | القرار |
|---|---|
| متجر Tameed المدمج (`resources/react`) | **يفضل موجود ومتعطّل.** `SITEKIT_STOREFRONT_ENABLED=true` بيخلّي Laravel يقدّم العربية بداله. مسحه هنا بيعمل conflict (modify/delete) مع أي تحديث للنواة بيلمسه، والأدمن بيستخدم `resources/react/shared` و`admin`. |
| `resources/noauf` (فرونت نوف) | نفس الكلام: **ميتمسحش من ريبو العميل.** الحل الصح إنه يتشال من **النواة** (يتنقل لريبو NoafAuto بس)، فيختفي من هنا مع أول تحديث. |
| الـ mock جوّه العربية (`src/data/mock`) | يفضل للتطوير (`VITE_USE_MOCK=true`). الـ build الحقيقي مش بيستخدمه، وبيتشال من الـ bundle بالـ tree-shaking لو اتعمل import ديناميك (`await import()`). |

## 3. خريطة الربط (العربية → Sitekit `/api/v1/store`)

### القراءة
| دالة العربية | Sitekit | ملاحظات الـ mapper |
|---|---|---|
| `getCars(filters)` | `GET /cars` | `q`←`search`، `brand`←`brands[]`، `category`←`type`، `fuel`←`fuel`، `sort`: `newest`←`latest`، و`monthly_asc` بتتحوّل لـ `price_asc` (القسط تابع للسعر) |
| `getFeaturedCars()` | `GET /home` ← `featured_cars` | |
| `getCar(slug)` | `GET /cars/{slug}` | `gallery.exterior/interior` من `exterior_images`/`interior_images` (labels عامة)، `features`←`features_list`، `cabinHighlights`←`specifications`، `colors`←`colors`، `monthly`←`min_installment` |
| `getAllCars()` (قوايم الحاسبة والمقارنة والطلب) | `GET /cars/search?q=` + `GET /cars/meta` | **تتشال.** تحميل كل السيارات مش هينفع مع داتا حقيقية (الاختبار كان على 500 سيارة). مكانها اختيار بحث (search-select) |
| Compare | `GET /cars/compare?cars[]=a&cars[]=b` | بدل ما يحمّل كل السيارات |
| `getBrands()` | `GET /brands` | |
| `getSlides()` | `GET /home` ← `hero_slides` | |
| `getOffers()` | `GET /offers` | `tag` (finance/model/cash) بييجي من حقل `tag` في العرض، و`carSlug` من `cars[0].slug` |
| `getArticles()` / `getArticle()` | `GET /blog`, `/blog/{slug}` | المقال بيرجع HTML. صفحة المقال **تعرض `html`** لو `sections` فاضية (تعديل صغير في `ArticlePage`) |
| `getFaqs`, `getTestimonials`, `getPartners` | `/faqs`, `/testimonials`, `/partners` | `quote`←`content`، `role`←`title` |
| `getSettings()` | `GET /settings/footer` + `/settings` | `hours` و`mapUrl` مش موجودين ← §5 |
| `getCustomerVideos()` | — | **ناقص** ← §5 |

**النصوص المترجمة:** العربية متوقعة `{ ar, en }`، وSitekit بيرجّع نص واحد مترجم حسب `Accept-Language`. الـ mapper بيعمل `L(s) = { ar: s, en: s }`، وكل طلب بيتعمل له refetch لما اللغة تتغيّر (اللغة بتدخل في الـ deps أو في الـ query key). كده مش محتاجين نغيّر الصفحات.

### الإرسال → CRM
| فورم العربية | Sitekit | بيتسجّل في |
|---|---|---|
| خطوة 1 في الحاسبة أو الطلب المخصص (`registerInterest`) | `POST /calculator/lead` بـ `is_submitted=false` | Lead فوراً، حتى لو العميل ما كمّلش |
| الحاسبة النهائية (`submitFinanceLead`) | `POST /calculator/lead` بـ `is_submitted=true`، و`car_ids`، و`salary`، و`monthly_obligations`، و`down_payment`، و`period_months`، و`monthly_installment`، و`preferred_color`، و`city` | Lead + Booking بيظهروا في `/admin/bookings` |
| طلب مخصص من الكتالوج | نفس `POST /calculator/lead` | Lead + Booking |
| طلب مخصص يدوي (سيارة مش موجودة) | `POST /contact` بـ `subject=car_import`، والتفاصيل في `message` | Lead |
| التواصل | `POST /contact` (الموضوع بيتحوّل لـ `SkContactSubject`) | Lead |

`has_personal_loan` و`has_mortgage` و`consent` بيتكتبوا في `notes`. ولو عايزينهم حقول تتفلتر في الـ CRM ← §5.

## 4. الحاسبة والأقساط "حقيقي"

- **النسب من الأدمن:** `GET /calculator/banks` بيرجّع البنوك ونسبها (`annual_rate`). مش هنستخدم `4.5%` الثابتة في `lib/finance.ts`.
- **الحساب لحظي في المتصفح** بنفس المعادلة اللي في النواة (`CalculatorApiService::calculate`، تقسيط على رصيد متناقص، وهي نفس معادلة `estimateFinance`). بس `annualRate` بييجي من البنك المختار. علشان كده مفيش request مع كل حركة slider.
- **الرقم النهائي من السيرفر:** عند الإرسال، `POST /calculator/calculate` بيتأكد من القسط، والـ Booking بيتحفظ بقسط محسوب في الباك إند (`BookingData`). كده محدش يقدر يبعت رقم مزوّر.
- **مدد التمويل والدفعة الأولى:** من إعدادات الحاسبة في الأدمن (`/settings/finance-solution`)، لو موجودة، بدل `TERMS` الثابتة.
- **`monthly` في كروت السيارات** = `min_installment` من الباك إند. يعني رقم واحد في كل مكان.
- **OTP (اختياري):** `POST /calculator/otp/send|verify` موجودين لو العميل عايز يتأكد من الرقم قبل التسجيل.

## 5. فجوات في النواة (تتعمل في Tameed كـ migrations إضافية، وبعدها release)

| الفجوة | الاقتراح | البديل من غير تعديل النواة |
|---|---|---|
| فيديوهات العملاء (صفحة من نحن) | جدول `customer_videos` أو `video_url` على `Testimonial` + endpoint | نخفي القسم لحد ما يتعمل |
| ~~مواعيد العمل + رابط الخريطة~~ | **مش فجوة:** موجودين في الإعدادات ← الفروع (`about_branches[0].working_hours` و`map_link`). كل سطر "الأيام: الوقت" | — |
| ~~حقول التمويل~~ | **مش فجوة:** `/calculator/lead` بيستقبل `city` و`has_personal_loan` و`has_mortgage_loan`، وبيحفظهم في `details` | — |
| مقالات بأقسام منظّمة | `content_blocks` JSON اختياري | عرض HTML (§3) |
| ترتيب حسب القسط | `sort=installment_asc` | `price_asc` |

## 6. Skeletons (بدل الـ spinner)

الصفحات كلها حالياً بتعرض `<Loading />` (spinner). الجديد:
- **`components/skeletons/`:** `CarCardSkeleton` و`CarGridSkeleton` و`CarDetailsSkeleton` و`HeroSkeleton` و`OfferCardSkeleton` و`ArticleCardSkeleton` و`ArticleSkeleton` و`CalculatorSkeleton` و`TextBlockSkeleton`. كلها Tailwind `animate-pulse` بنفس مقاسات الكروت الحقيقية، فالصفحة مش بتتنطّط (CLS = 0).
- **`Suspense` في `App.tsx`:** skeleton للصفحة نفسها بدل `Loading min-h-screen`.
- **حالة الخطأ:** `ErrorState` بزرار "إعادة المحاولة" (`reload`) في كل صفحة. وحالة فاضية `EmptyState` (مفيش سيارات بالفلاتر دي).
- **Prefetch:** hover على كارت السيارة بيحمّل تفاصيلها مسبقاً.

## 7. مراحل التنفيذ

| # | المرحلة | الملفات | تقدير |
|---|---|---|---|
| 1 | قاعدة البيانات + `migrate` + seed الصلاحيات والأدمن + تجربة `sitekit:storefront:build` | Laravel | ساعتين |
| 2 | `sitekit-sdk/mappers.ts` (toCar, toBrand, toOffer, toArticle, toSlide, toSettings, toPaginated, L) | storefront | يوم |
| 3 | إعادة كتابة `services/cars.ts` و`content.ts` و`leads.ts` (الـ mock فاضل ورا `USE_MOCK`) | storefront | يوم |
| 4 | شيل `getAllCars`: search-select في الحاسبة والطلب المخصص، و`/cars/compare` في المقارنة | storefront | يوم |
| 5 | الحاسبة الحقيقية (بنوك، نسب، تأكيد من السيرفر، lead من الخطوة 1) | storefront | يوم |
| 6 | Skeletons + Error/Empty states + refetch مع تغيير اللغة | storefront | يوم |
| 7 | Seeder لمحتوى العربية من الـ mock (سلايدز، عروض، FAQs، آراء، شركاء، إعدادات، ماركات، أنواع سيارات بـ slugs: suv/sedan/sport/...) + رفع الصور من `public/images` للأدمن | `database/seeders/Alaraba*` (ملفات جديدة) | يوم |
| 8 | سد فجوات §5 في **Tameed** + release + merge هنا | النواة | 1–2 يوم |
| 9 | اختبار شامل: فلاتر، مقارنة، حاسبة، كل فورم بيوصل `/admin/leads` و`/admin/bookings`، اللغتين، SEO (عنوان صفحة السيارة من الداتابيز) | — | يوم |

**الإجمالي:** حوالي **8–10 أيام**. لو اتأجلت المرحلة 8 (والبدائل في §5 كفاية)، يبقوا **7 أيام**.

## 8. قرارات محتاجة منك

1. **ريبو GitHub:** اسمه إيه وفي أنهي org؟ (الاقتراح: `oxtechuk/AlarabaAuto`، private)
2. **TanStack Query** للفرونت (كاش، منع تكرار الطلبات، prefetch، refetch مع اللغة) بدل `useAsync`؟ (dependency جديدة في `resources/storefront`)
3. **فجوات §5:** نعملها في النواة دلوقتي، ولا نمشي بالبدائل؟
4. **شيل `resources/noauf` من النواة** (ينتقل لريبو NoafAuto بس)؟
