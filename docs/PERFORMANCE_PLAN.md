# خطة تسريع موقع العربية الموثوقة (AlarabaAuto)

> اتكتبت في 2026-12-16 بعد قياس فعلي على http://127.0.0.1:8010.
> القاعدة: أي تعديل في ملفات النواة (Tameed) يتعمل في Tameed الأول ويتسحب بـ `git merge`، ومنتعدّلهوش هنا.
> اللي يخص الفرونت بتاعنا بس (`resources/storefront`) يتعمل هنا على طول.

---

## 1. القياسات (الوضع الحالي)

### زمن رد السيرفر (كل طلب، بالمللي ثانية)

| الطلب | الحجم | دلوقتي (`artisan serve` + Xdebug) | من غير Xdebug + OPcache | + `php artisan optimize` |
|---|---|---|---|---|
| `/` (الصفحة الرئيسية) | 31 KB | 860 – 1190 | 245 – 280 | **140** |
| `/api/v1/store/home` | 75 KB | 550 – 730 | 265 – 345 | **60 – 90** |
| `/api/v1/store/settings/footer` | 0.7 KB | 520 – 1080 | 250 – 350 | **57 – 76** |
| `/api/v1/store/brands` | 2.3 KB | 530 – 590 | 155 – 210 | **76 – 98** |
| `/api/v1/store/cars?per_page=6` | 7 KB | 630 – 770 | 200 – 250 | **120 – 130** |

**الخلاصة:** البطء مش من حجم الداتا. طلب حجمه 721 بايت بياخد ثانية. البطء من **بيئة التشغيل المحلية**، والإعدادات الصح بتخلّي كل طلب أسرع **حوالي 10 مرات**.

### تحميل الصفحة الرئيسية من المتصفح

| النوع | العدد | ملاحظات |
|---|---|---|
| طلبات API | 4 | `home` و`brands` و`settings/footer` و`tracking.js` |
| JavaScript | 4 | `vendor-react` 251KB، `index` 97KB، `routes` 71KB (قبل الضغط) |
| خطوط | 13 | حوالي 218KB (Alexandria عربي/لاتيني × 5 أوزان + Montserrat × 5) |
| صور | 7 | صورة الـ hero الأصلية PNG حجمها **709KB** على الديسكتوب |
| **الإجمالي** | **30 طلب** | |

### الأسباب، مرتبة حسب التأثير

1. **`php artisan serve`** بيشتغل بـ **worker واحد**، فالـ 30 طلب بيستنوا بعض في طابور، وزمن الصفحة كلها بيبقى مجموع أزمنة الطلبات.
2. **Xdebug شغال** (`xdebug.mode=develop`) و**OPcache مقفول في الـ CLI**. ده لوحده بيبطّأ كل طلب حوالي 3 مرات.
3. **مفيش cache للـ config والـ routes والـ events**، فـ Laravel بيقرا كل ملفات الإعدادات مع كل طلب.
4. `APP_DEBUG=true` و`LOG_LEVEL=debug`، والـ cache والـ session على قاعدة البيانات (`database` driver).
5. **مفيش ضغط gzip/brotli**: الـ `home` API بيوصل 75KB، ولو مضغوط هيبقى حوالي 10KB.
6. **مفيش `Cache-Control` طويل للملفات الثابتة** (`/storefront/assets/*` أسماؤها فيها hash، يعني ينفع تتخزن سنة كاملة).
7. **صورة الـ hero** على الديسكتوب بتتحمل PNG أصلي 709KB، لأن أكبر مقاس thumbnail في النواة 768px.
8. **الـ `home` API بيرجع 75KB**، والفرونت بيستخدم منهم `hero_slides` و`featured_cars` بس (`budget_ranges` لوحده 21KB).
9. **طلب `settings/footer` مكرر**: الـ shell بيحط نفس الداتا جاهزة في `window.__BOOT_SETTINGS__`، والفرونت مش بيستخدمها.
10. **سلسلة تحميل متتالية**: HTML ← JS ← chunk الصفحة ← API ← الصور. الـ API مبيبدأش غير بعد ما React يشتغل.

---

## 2. الخطة

### المرحلة أ: بيئة التشغيل المحلية (فوري، من غير ما نلمس الكود)

| # | الخطوة | التأثير المتوقع |
|---|---|---|
| أ1 | تشغيل الموقع على **Apache بتاع WAMP** (virtual host مثلاً `alaraba.test` يشاور على `public/`) بدل `artisan serve`. Apache بيخدم طلبات كتير مع بعض. لو هنفضل على `artisan serve`: `PHP_CLI_SERVER_WORKERS=4` في `.env` | الطلبات تشتغل بالتوازي بدل الطابور |
| أ2 | قفل Xdebug: `xdebug.mode=off` في `php.ini` (ونشغّله بس وقت الـ debugging) | حوالي 3x أسرع |
| أ3 | تفعيل OPcache: `opcache.enable=1` (ولو هنفضل على CLI: `opcache.enable_cli=1`) | جزء من الـ 3x |
| أ4 | `php artisan optimize` (config + routes + events + views). ملاحظة: بعد أي تعديل في `.env` أو `config/` لازم يتعاد، أو نعمل `optimize:clear` | حوالي 2–3x زيادة (250ms ← 65ms) |

> القياس بعد أ2 + أ3 + أ4 موجود في الجدول فوق: من حوالي 700ms لحوالي 65ms لكل طلب API.

### المرحلة ب: سيرفر الإنتاج (وقت الرفع)

`deploy.sh` بيعمل `artisan optimize` و`composer --optimize-autoloader` من نفسه. الباقي إعدادات سيرفر:

| # | الخطوة |
|---|---|
| ب1 | `.env` الإنتاج: `APP_ENV=production` و`APP_DEBUG=false` و`LOG_LEVEL=warning` |
| ب2 | PHP-FPM + OPcache (`opcache.enable=1`, `memory_consumption=256`, `max_accelerated_files=20000`, `validate_timestamps=0`، والـ deploy يعمل reload لـ php-fpm) |
| ب3 | **Redis** للـ cache والـ session والـ queue (موجود جاهز في لوحة التحكم ← الإعدادات ← تبويب "السيرفر") بدل `database` |
| ب4 | **ضغط gzip/brotli** على مستوى السيرفر (nginx `gzip on` / Apache `mod_deflate`) لـ HTML وJSON وJS وCSS وSVG |
| ب5 | **HTTP/2 أو HTTP/3** وTLS (أو Cloudflare قدام الموقع، ومدعوم في نفس التبويب) |
| ب6 | `Cache-Control: public, max-age=31536000, immutable` لـ `/storefront/assets/*` و`/build/assets/*` و`/thumbs/*` |
| ب7 | تشغيل الـ queue worker (`queue:work`) عشان الـ tracking والواتساب ميتأخروش داخل الطلب |
| ب8 | `php artisan images:optimize-existing` مرة واحدة: يحوّل الصور الموجودة اللي أكبر من 300KB لـ WebP |

### المرحلة ج: الفرونت (`resources/storefront`، شغلنا وينفع نعمله هنا)

| # | الخطوة | المكسب |
|---|---|---|
| ج1 | الفوتر يقرا `window.__BOOT_SETTINGS__` الأول، وميطلبش `settings/footer` إلا لو مش موجود | طلب API أقل في كل صفحة |
| ج2 | يبدأ طلب `home` في `main.tsx` **قبل** ما React يشتغل (preload في الـ service cache الموجودة) | الـ API بيشتغل بالتوازي مع تحميل JS |
| ج3 | `<link rel="preload">` لخطَّي Alexandria عربي الأساسيين (400 و700) | النص يظهر بالخط الصح أسرع ومن غير قفزة |
| ج4 | مراجعة الأوزان: 500 و600 قريبين من بعض جداً؛ لو التصميم يسمح ندمجهم في وزن واحد ونوفّر 4 ملفات خطوط | 13 ← 9 خطوط |
| ج5 | prefetch لـ chunks الصفحات الأساسية (السيارات وتفاصيل السيارة) وقت الـ idle أو عند الـ hover على اللينك | التنقل بين الصفحات يبقى فوري |
| ج6 | تخزين نتايج الـ API في `sessionStorage` (stale-while-revalidate) | الرجوع للصفحة أو الـ refresh يعرض فوراً ويحدّث في الخلفية |
| ج7 | `width` و`height` لكل الصور الثابتة | مفيش قفزات في التصميم (CLS) |

### المرحلة د: النواة (Tameed upstream، وبعدين `git merge` هنا)

| # | الخطوة | المكسب |
|---|---|---|
| د1 | إضافة مقاسات 1280 و1600 لـ `ImageThumbnailService::WIDTHS` | صورة الـ hero على الديسكتوب: 709KB ← حوالي 60–100KB |
| د2 | middleware ضغط اختياري للـ API لو السيرفر مش بيضغط (أو توثيق إعداد السيرفر) | `home` من 75KB لحوالي 10KB |
| د3 | `home` API يقبل `?sections=hero_slides,featured_cars` ويرجّع المطلوب بس | 75KB ← حوالي 15KB |
| د4 | الـ shell (`StorefrontManager`) يحط بيانات الصفحة الأولى جاهزة في الـ HTML (زي `__BOOT_SETTINGS__`) ويضيف `<link rel="preload" as="image">` لأول صورة hero | الـ LCP يبدأ من أول HTML من غير ما يستنى JS وAPI |
| د5 | رفع مقاسات `/thumbs` في `srcset` عندنا بعد د1 (تعديل سطر واحد في `Img`) | |

---

## 3. الترتيب المقترح

1. **أ1 – أ4** (ساعة تقريباً): ده هيحل أغلب البطء اللي باين محلياً.
2. **ج1 – ج3، وج5** (نص يوم): شغل في الفرونت بتاعنا، من غير ما نلمس النواة.
3. **د1 – د4** في Tameed، ونعمل release، ونسحبه هنا.
4. **ب1 – ب8** مع أول رفع على السيرفر.
5. ج4 وج6 وج7 تحسينات تكميلية.

## 4. أهداف القياس

اختبار Lighthouse (موبايل) على الرئيسية وصفحة السيارات وتفاصيل سيارة:

| المقياس | الهدف |
|---|---|
| TTFB | أقل من 200ms |
| LCP | أقل من 2.5 ثانية |
| CLS | أقل من 0.1 |
| Total Blocking Time | أقل من 200ms |
| حجم أول تحميل (مضغوط) | أقل من 500KB |
