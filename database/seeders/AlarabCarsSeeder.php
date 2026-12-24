<?php

namespace Database\Seeders;

use App\Models\Brand;
use App\Models\Car;
use App\Models\CarCategory;
use App\Models\CarModel;
use App\Models\Feature;
use App\Models\SafetyFeature;
use App\Models\Specification;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Storage;

/**
 * Seeds all 35 Al Araba Al Mawthouqa cars from the official price sheet CSV
 * with full AR/EN descriptions, specs, features, safety features, cabin specs,
 * color options, and real exterior + interior WebP images.
 *
 * Photos live in database/seeders/images/alarab/{slug}/ (front-3-4, front, interior)
 * and are published to the public disk under cars/alarab/{slug}/.
 *
 * Safe to run repeatedly (idempotent, matched by English slug):
 *   php artisan db:seed --class=AlarabCarsSeeder
 *
 * NOTE: Hyundai Azera Standard 2026 cash_price in the source CSV was "14500" with
 * monthly installment "2260" (missing trailing zero); set to 145000 here — verify before launch.
 */
class AlarabCarsSeeder extends Seeder
{
    private const SOURCE_DIR = 'seeders/images/alarab';

    private const TARGET_DIR = 'cars/alarab';

    /** @var array<string, array{ar: string, en: string, sort_order: int}> */
    private const CATEGORIES = [
        'sedan' => ['ar' => 'سيدان', 'en' => 'Sedan', 'sort_order' => 1],
        'suv' => ['ar' => 'دفع رباعي', 'en' => 'SUV', 'sort_order' => 2],
        'crossover' => ['ar' => 'كروس أوفر', 'en' => 'Crossover', 'sort_order' => 3],
        'compact' => ['ar' => 'مدمجة / هاتشباك', 'en' => 'Compact', 'sort_order' => 4],
        'pickup' => ['ar' => 'بيك آب', 'en' => 'Pickup', 'sort_order' => 5],
    ];

    /** @var list<array{ar: string, en: string, icon: string}> */
    private const DEFAULT_SAFETY_STANDARD = [
        ['ar' => 'وسائد هوائية أمامية', 'en' => 'Front airbags', 'icon' => 'bi bi-shield-check'],
        ['ar' => 'نظام مانع انغلاق المكابح ABS', 'en' => 'ABS braking system', 'icon' => 'bi bi-shield-check'],
        ['ar' => 'نظام الثبات الإلكتروني ESP', 'en' => 'Electronic stability control', 'icon' => 'bi bi-shield-check'],
        ['ar' => 'نظام مراقبة ضغط الإطارات TPMS', 'en' => 'Tire pressure monitoring', 'icon' => 'bi bi-shield-check'],
        ['ar' => 'كاميرا خلفية وحساسات ركن', 'en' => 'Rear camera & parking sensors', 'icon' => 'bi bi-camera-video'],
    ];

    /** @var list<array{ar: string, en: string, icon: string}> */
    private const DEFAULT_SAFETY_FULL = [
        ['ar' => '6 وسائد هوائية', 'en' => '6 airbags', 'icon' => 'bi bi-shield-check'],
        ['ar' => 'نظام مانع انغلاق المكابح ABS', 'en' => 'ABS braking system', 'icon' => 'bi bi-shield-check'],
        ['ar' => 'نظام الثبات الإلكتروني ESP', 'en' => 'Electronic stability control', 'icon' => 'bi bi-shield-check'],
        ['ar' => 'مراقبة النقطة العمياء', 'en' => 'Blind-spot monitoring', 'icon' => 'bi bi-eye'],
        ['ar' => 'كاميرا 360 درجة وحساسات ركن', 'en' => '360-degree camera & parking sensors', 'icon' => 'bi bi-camera-video'],
        ['ar' => 'نظام المساعدة في الحفاظ على المسار', 'en' => 'Lane keeping assist', 'icon' => 'bi bi-signpost-2'],
    ];

    public function run(): void
    {
        $brandCache = [];
        $categoryCache = [];

        foreach ($this->cars() as $index => $data) {
            $brandSlug = $data['brand']['slug'];
            if (! isset($brandCache[$brandSlug])) {
                $brandCache[$brandSlug] = Brand::query()->updateOrCreate(
                    ['slug' => $brandSlug],
                    [
                        'name' => ['ar' => $data['brand']['ar'], 'en' => $data['brand']['en']],
                        'is_active' => true,
                    ],
                );
            }
            $brand = $brandCache[$brandSlug];

            $type = $data['type'];
            if (! isset($categoryCache[$type])) {
                $catMeta = self::CATEGORIES[$type];
                $categoryCache[$type] = CarCategory::query()->updateOrCreate(
                    ['slug' => $type],
                    [
                        'name' => ['ar' => $catMeta['ar'], 'en' => $catMeta['en']],
                        'sort_order' => $catMeta['sort_order'],
                        'is_active' => true,
                    ],
                );
            }
            $category = $categoryCache[$type];

            $carModel = CarModel::query()->firstOrCreate(
                [
                    'brand_id' => $brand->id,
                    'name->en' => $data['model'],
                ],
                [
                    'name' => ['ar' => $data['model_ar'] ?? $data['model'], 'en' => $data['model']],
                    'is_active' => true,
                ],
            );

            $images = $this->publishImages($data['slug']);
            if ($images === []) {
                $this->command?->warn("No photos found for {$data['slug']}, skipped.");

                continue;
            }

            $car = Car::query()->where('slug->en', $data['slug'])->first() ?? new Car;
            $car->fill([
                'brand_id' => $brand->id,
                'category_id' => $category->id,
                'car_model_id' => $carModel->id,
                'name' => $data['name'],
                'slug' => ['ar' => $data['slug_ar'], 'en' => $data['slug']],
                'model' => $data['model'],
                'year' => $data['year'],
                'type' => $type,
                'color' => $data['colors'][0]['name'] ?? null,
                'colors' => $data['colors'],
                'cash_price' => $data['price'],
                'min_down_payment' => (int) round($data['price'] * 0.1),
                'min_installment' => $data['installment'],
                'description' => $data['description'],
                'features' => [
                    'ar' => implode('، ', array_column($data['features'], 'ar')),
                    'en' => implode(', ', array_column($data['features'], 'en')),
                ],
                'specs' => $data['specs'],
                'thumbnail' => $images[0]['path'],
                'is_featured' => $data['featured'] ?? false,
                'is_active' => true,
                'is_highlighted' => $data['highlight'] ?? 'none',
                'availability_status' => 'available',
            ]);
            $car->save();

            $car->features_list()->sync(array_map(
                fn (array $feature): int => Feature::query()->updateOrCreate(
                    ['name->en' => $feature['en']],
                    ['name' => ['ar' => $feature['ar'], 'en' => $feature['en']], 'icon' => 'bi bi-patch-check'],
                )->id,
                $data['features'],
            ));

            $safetyList = ($data['full_safety'] ?? false)
                ? self::DEFAULT_SAFETY_FULL
                : self::DEFAULT_SAFETY_STANDARD;

            $car->safety_features()->sync(array_map(
                fn (array $safety): int => SafetyFeature::query()->updateOrCreate(
                    ['name->en' => $safety['en']],
                    ['name' => ['ar' => $safety['ar'], 'en' => $safety['en']], 'icon' => $safety['icon']],
                )->id,
                $safetyList,
            ));

            $cabinSpecs = [
                ['ar' => "المحرك: {$data['specs']['engine']}", 'en' => "Engine: {$data['specs']['engine']}", 'icon' => 'bi bi-speedometer2'],
                ['ar' => "القوة: {$data['specs']['hp']}", 'en' => "Power: {$data['specs']['hp']}", 'icon' => 'bi bi-lightning-charge'],
                ['ar' => "ناقل الحركة: {$data['specs']['gearbox']}", 'en' => "Gearbox: {$data['specs']['gearbox']}", 'icon' => 'bi bi-gear'],
                ['ar' => "الدفع: {$data['specs']['drive']}", 'en' => "Drive: {$data['specs']['drive']}", 'icon' => 'bi bi-compass'],
                ['ar' => "عدد المقاعد: {$data['specs']['seats']}", 'en' => "Seats: {$data['specs']['seats']}", 'icon' => 'bi bi-people'],
            ];

            $car->specifications()->sync(array_map(
                fn (array $spec): int => Specification::query()->updateOrCreate(
                    ['name->en' => $spec['en']],
                    ['name' => ['ar' => $spec['ar'], 'en' => $spec['en']], 'icon' => $spec['icon']],
                )->id,
                $cabinSpecs,
            ));

            $car->images()->delete();
            foreach ($images as $sortOrder => $image) {
                $car->images()->create([
                    'image_path' => $image['path'],
                    'type' => $image['type'],
                    'alt' => $data['name']['ar'],
                    'sort_order' => $sortOrder,
                ]);
            }

            $this->command?->info(sprintf('[%02d] %s — %d SAR (%d photos)', $index + 1, $data['name']['en'], $data['price'], count($images)));
        }
    }

    /**
     * Copies the car's WebP photos to the public disk.
     * Order: front-3-4 (hero/thumbnail) -> front -> interior.
     *
     * @return list<array{path: string, type: string}>
     */
    private function publishImages(string $slug): array
    {
        $files = glob(database_path(self::SOURCE_DIR."/{$slug}/*.webp")) ?: [];

        usort($files, function (string $a, string $b): int {
            $rank = function (string $path): int {
                $name = basename($path);
                if (str_contains($name, 'front-3-4')) {
                    return 0;
                }
                if (str_contains($name, 'interior')) {
                    return 2;
                }

                return 1;
            };

            return [$rank($a), basename($a)] <=> [$rank($b), basename($b)];
        });

        return array_map(function (string $file) use ($slug): array {
            $filename = basename($file);
            $path = self::TARGET_DIR."/{$slug}/{$filename}";
            Storage::disk('public')->put($path, file_get_contents($file));

            return [
                'path' => $path,
                'type' => str_contains($filename, 'interior') ? 'interior' : 'exterior',
            ];
        }, $files);
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function cars(): array
    {
        $white = ['name' => 'أبيض / White', 'hex' => '#F4F4F2'];
        $black = ['name' => 'أسود / Black', 'hex' => '#111111'];
        $silver = ['name' => 'فضي / Silver', 'hex' => '#B8BCC0'];
        $grey = ['name' => 'رمادي / Grey', 'hex' => '#5A5E63'];
        $red = ['name' => 'أحمر / Red', 'hex' => '#9E1B1F'];
        $blue = ['name' => 'أزرق / Blue', 'hex' => '#1E3A5F'];
        $green = ['name' => 'أخضر / Green', 'hex' => '#2F4F3E'];
        $beige = ['name' => 'بيج / Beige', 'hex' => '#C9B99B'];

        $hyundai = ['slug' => 'hyundai', 'ar' => 'هيونداي', 'en' => 'Hyundai'];
        $toyota = ['slug' => 'toyota', 'ar' => 'تويوتا', 'en' => 'Toyota'];
        $kia = ['slug' => 'kia', 'ar' => 'كيا', 'en' => 'Kia'];
        $nissan = ['slug' => 'nissan', 'ar' => 'نيسان', 'en' => 'Nissan'];
        $suzuki = ['slug' => 'suzuki', 'ar' => 'سوزوكي', 'en' => 'Suzuki'];
        $jetour = ['slug' => 'jetour', 'ar' => 'جيتور', 'en' => 'Jetour'];
        $mg = ['slug' => 'mg', 'ar' => 'إم جي', 'en' => 'MG'];
        $baw = ['slug' => 'baw', 'ar' => 'باو', 'en' => 'BAW'];
        $chery = ['slug' => 'chery', 'ar' => 'شيري', 'en' => 'Chery'];
        $soueast = ['slug' => 'soueast', 'ar' => 'ساوايست', 'en' => 'Soueast'];
        $ford = ['slug' => 'ford', 'ar' => 'فورد', 'en' => 'Ford'];
        $gmc = ['slug' => 'gmc', 'ar' => 'جي إم سي', 'en' => 'GMC'];
        $geely = ['slug' => 'geely', 'ar' => 'جيلي', 'en' => 'Geely'];
        $gac = ['slug' => 'gac', 'ar' => 'جاك', 'en' => 'GAC'];

        return [
            // 1. Hyundai Sonata Fleet 2026
            [
                'slug' => 'hyundai-sonata-fleet-2026',
                'slug_ar' => 'هيونداي-سوناتا-فليت-2026',
                'brand' => $hyundai,
                'name' => ['ar' => 'هيونداي سوناتا فليت', 'en' => 'Hyundai Sonata Fleet'],
                'model' => 'Sonata',
                'model_ar' => 'سوناتا',
                'year' => 2026,
                'type' => 'sedan',
                'price' => 104880,
                'installment' => 1850,
                'featured' => true,
                'highlight' => 'featured',
                'specs' => [
                    'engine' => '2.5L 4 سلندر',
                    'hp' => '191 حصان',
                    'torque' => '245 نيوتن متر',
                    'gearbox' => 'أوتوماتيك 8 سرعات',
                    'drive' => 'دفع أمامي FWD',
                    'fuel' => 'بنزين',
                    'seats' => '5',
                    'acceleration' => '8.5 ثانية (0-100)',
                    'max_speed' => '210 كم/س',
                ],
                'colors' => [$white, $black, $silver, $grey],
                'description' => [
                    'ar' => 'هيونداي سوناتا فليت 2026 بتصميمها الجريء وخط الإضاءة الأمامي المتصل تجمع بين الأناقة والعملية للقيادة اليومية والرحلات الطويلة. تأتي بمحرك 2.5 لتر اقتصادي وقوي مرتبط بناقل حركة أوتوماتيكي من 8 سرعات مع مقصورة واسعة وتقنيات حديثة.',
                    'en' => 'The 2026 Hyundai Sonata Fleet combines bold styling and a full-width light bar with everyday practicality. Powered by an efficient 2.5L engine paired with an 8-speed automatic transmission, it offers a spacious cabin and modern tech.',
                ],
                'features' => [
                    ['ar' => 'شاشة وسطية تدعم Apple CarPlay و Android Auto', 'en' => 'Touchscreen with Apple CarPlay & Android Auto'],
                    ['ar' => 'إضاءة LED أمامية متصلة', 'en' => 'Full-width LED daytime running lights'],
                    ['ar' => 'مكيف هواء بفتحات خلفية', 'en' => 'Air conditioning with rear vents'],
                    ['ar' => 'مثبت سرعة وتحكم من المقود', 'en' => 'Cruise control & steering wheel controls'],
                    ['ar' => 'فرامل يد كهربائية مع Auto Hold', 'en' => 'Electronic parking brake with Auto Hold'],
                ],
            ],

            // 2. Hyundai Elantra Smart 2026
            [
                'slug' => 'hyundai-elantra-smart-2026',
                'slug_ar' => 'هيونداي-النترا-سمارت-2026',
                'brand' => $hyundai,
                'name' => ['ar' => 'هيونداي النترا سمارت', 'en' => 'Hyundai Elantra Smart'],
                'model' => 'Elantra',
                'model_ar' => 'النترا',
                'year' => 2026,
                'type' => 'sedan',
                'price' => 84900,
                'installment' => 1519,
                'featured' => true,
                'highlight' => 'trending',
                'specs' => [
                    'engine' => '1.6L 4 سلندر',
                    'hp' => '123 حصان',
                    'torque' => '154 نيوتن متر',
                    'gearbox' => 'أوتوماتيك 6 سرعات',
                    'drive' => 'دفع أمامي FWD',
                    'fuel' => 'بنزين',
                    'seats' => '5',
                    'acceleration' => '10.6 ثانية (0-100)',
                    'max_speed' => '195 كم/س',
                ],
                'colors' => [$white, $silver, $grey, $black],
                'description' => [
                    'ar' => 'هيونداي النترا سمارت 2026 من أكثر سيارات السيدان طلباً في المملكة بفضل تصميمها العصري واقتصاديتها الممتازة في استهلاك الوقود. خيار مثالي للشباب والعائلات الصغيرة مع مقصورة مريحة وتجهيزات عملية متكاملة.',
                    'en' => 'The 2026 Hyundai Elantra Smart is one of Saudi Arabia’s most popular sedans thanks to its sharp design and excellent fuel economy. Ideal for daily commuters and small families with a comfortable, well-equipped cabin.',
                ],
                'features' => [
                    ['ar' => 'شاشة وسطية 8 بوصة', 'en' => '8-inch infotainment screen'],
                    ['ar' => 'دخول ذكي وتشغيل بزر', 'en' => 'Smart entry & push-button start'],
                    ['ar' => 'مصابيح أمامية LED', 'en' => 'LED headlights'],
                    ['ar' => 'حساسات ركن أمامية وخلفية', 'en' => 'Front and rear parking sensors'],
                    ['ar' => 'مثبت سرعة', 'en' => 'Cruise control'],
                ],
            ],

            // 3. Hyundai Accent Fleet 2027
            [
                'slug' => 'hyundai-accent-fleet-2027',
                'slug_ar' => 'هيونداي-اكسنت-فليت-2027',
                'brand' => $hyundai,
                'name' => ['ar' => 'هيونداي اكسنت فليت', 'en' => 'Hyundai Accent Fleet'],
                'model' => 'Accent',
                'model_ar' => 'اكسنت',
                'year' => 2027,
                'type' => 'sedan',
                'price' => 69000,
                'installment' => 1350,
                'featured' => false,
                'highlight' => 'new_arrival',
                'specs' => [
                    'engine' => '1.5L 4 سلندر',
                    'hp' => '115 حصان',
                    'torque' => '144 نيوتن متر',
                    'gearbox' => 'أوتوماتيك CVT',
                    'drive' => 'دفع أمامي FWD',
                    'fuel' => 'بنزين',
                    'seats' => '5',
                    'acceleration' => '11.3 ثانية (0-100)',
                    'max_speed' => '185 كم/س',
                ],
                'colors' => [$white, $silver, $grey, $black],
                'description' => [
                    'ar' => 'هيونداي اكسنت فليت موديل 2027 تأتي بتصميم عصري ومقصورة أرحب من أي وقت مضى مع كفاءة عالية في استهلاك الوقود واعتمادية هيونداي المعروفة. سيارة عملية ومناسبة للاستخدام اليومي داخل المدن.',
                    'en' => 'The 2027 Hyundai Accent Fleet arrives with modern styling, a roomier cabin, great fuel efficiency, and proven Hyundai reliability—built for effortless daily city driving.',
                ],
                'features' => [
                    ['ar' => 'ناقل حركة CVT اقتصادي', 'en' => 'Fuel-efficient CVT transmission'],
                    ['ar' => 'إضاءة نهارية LED', 'en' => 'LED daytime running lights'],
                    ['ar' => 'نظام صوتي مع بلوتوث و USB', 'en' => 'Audio system with Bluetooth & USB'],
                    ['ar' => 'مكيف هواء بفتحات خلفية', 'en' => 'Air conditioning with rear vents'],
                    ['ar' => 'تحكم في الصوت من المقود', 'en' => 'Steering wheel audio controls'],
                ],
            ],

            // 4. Hyundai Accent Fleet 2026
            [
                'slug' => 'hyundai-accent-fleet-2026',
                'slug_ar' => 'هيونداي-اكسنت-فليت-2026',
                'brand' => $hyundai,
                'name' => ['ar' => 'هيونداي اكسنت فليت', 'en' => 'Hyundai Accent Fleet'],
                'model' => 'Accent',
                'model_ar' => 'اكسنت',
                'year' => 2026,
                'type' => 'sedan',
                'price' => 68000,
                'installment' => 1190,
                'featured' => false,
                'highlight' => 'trending',
                'specs' => [
                    'engine' => '1.5L 4 سلندر',
                    'hp' => '115 حصان',
                    'torque' => '144 نيوتن متر',
                    'gearbox' => 'أوتوماتيك CVT',
                    'drive' => 'دفع أمامي FWD',
                    'fuel' => 'بنزين',
                    'seats' => '5',
                    'acceleration' => '11.3 ثانية (0-100)',
                    'max_speed' => '185 كم/س',
                ],
                'colors' => [$white, $silver, $grey, $black],
                'description' => [
                    'ar' => 'هيونداي اكسنت فليت 2026 الخيار الاقتصادي الأول للسيدان المدمجة، بقسط شهري ميسّر ومصاريف تشغيل وصيانة منخفضة. توفر مساحة ممتازة للركاب والصندوق الخلفي مع قيادة سلسة.',
                    'en' => 'The 2026 Hyundai Accent Fleet is a top value compact sedan with an affordable monthly installment and low running costs, offering generous passenger and trunk space.',
                ],
                'features' => [
                    ['ar' => 'ناقل حركة CVT اقتصادي', 'en' => 'Fuel-efficient CVT transmission'],
                    ['ar' => 'إضاءة نهارية LED', 'en' => 'LED daytime running lights'],
                    ['ar' => 'نظام صوتي مع بلوتوث و USB', 'en' => 'Audio system with Bluetooth & USB'],
                    ['ar' => 'مكيف هواء بفتحات خلفية', 'en' => 'Air conditioning with rear vents'],
                    ['ar' => 'تحكم في الصوت من المقود', 'en' => 'Steering wheel audio controls'],
                ],
            ],

            // 5. Nissan Altima Standard 2026
            [
                'slug' => 'nissan-altima-standard-2026',
                'slug_ar' => 'نيسان-التيما-ستاندر-2026',
                'brand' => $nissan,
                'name' => ['ar' => 'نيسان التيما ستاندر', 'en' => 'Nissan Altima Standard'],
                'model' => 'Altima',
                'model_ar' => 'التيما',
                'year' => 2026,
                'type' => 'sedan',
                'price' => 102000,
                'installment' => 1849,
                'featured' => false,
                'highlight' => 'none',
                'specs' => [
                    'engine' => '2.5L 4 سلندر',
                    'hp' => '188 حصان',
                    'torque' => '244 نيوتن متر',
                    'gearbox' => 'أوتوماتيك Xtronic CVT',
                    'drive' => 'دفع أمامي FWD',
                    'fuel' => 'بنزين',
                    'seats' => '5',
                    'acceleration' => '8.3 ثانية (0-100)',
                    'max_speed' => '220 كم/س',
                ],
                'colors' => [$white, $black, $silver, $grey],
                'description' => [
                    'ar' => 'نيسان التيما ستاندر 2026 سيدان متوسطة الحجم تجمع بين مقاعد Zero Gravity المريحة والأداء السلس لمحرك 2.5 لتر. مثالية للخطوط السريعة والاستخدام العائلي اليومي بتكلفة تشغيل متوازنة.',
                    'en' => 'The 2026 Nissan Altima Standard is a refined midsize sedan featuring Zero Gravity seats and a smooth 2.5L engine—ideal for highway cruising and everyday family comfort.',
                ],
                'features' => [
                    ['ar' => 'مقاعد Zero Gravity مريحة', 'en' => 'Zero Gravity front seats'],
                    ['ar' => 'شاشة لمس تدعم Apple CarPlay و Android Auto', 'en' => 'Touchscreen with Apple CarPlay & Android Auto'],
                    ['ar' => 'تشغيل السيارة عن بُعد', 'en' => 'Remote engine start'],
                    ['ar' => 'مثبت سرعة وتحكم من المقود', 'en' => 'Cruise control & steering wheel controls'],
                    ['ar' => 'إضاءة أمامية LED', 'en' => 'LED headlights'],
                ],
            ],

            // 6. Toyota Corolla Standard 2026
            [
                'slug' => 'toyota-corolla-standard-2026',
                'slug_ar' => 'تويوتا-كورولا-ستاندر-2026',
                'brand' => $toyota,
                'name' => ['ar' => 'تويوتا كورولا ستاندر', 'en' => 'Toyota Corolla Standard'],
                'model' => 'Corolla',
                'model_ar' => 'كورولا',
                'year' => 2026,
                'type' => 'sedan',
                'price' => 82600,
                'installment' => 1399,
                'featured' => true,
                'highlight' => 'trending',
                'specs' => [
                    'engine' => '1.5L 3 سلندر',
                    'hp' => '119 حصان',
                    'torque' => '148 نيوتن متر',
                    'gearbox' => 'أوتوماتيك CVT',
                    'drive' => 'دفع أمامي FWD',
                    'fuel' => 'بنزين',
                    'seats' => '5',
                    'acceleration' => '11.0 ثانية (0-100)',
                    'max_speed' => '190 كم/س',
                ],
                'colors' => [$white, $silver, $grey, $black],
                'description' => [
                    'ar' => 'تويوتا كورولا ستاندر 2026 رمز الاعتمادية والقيمة العالية عند إعادة البيع. توفر قيادة هادئة واستهلاك وقود اقتصادي جداً مع مقصورة متقنة وتجهيزات عملية تناسب جميع الاستخدامات.',
                    'en' => 'The 2026 Toyota Corolla Standard is the benchmark for reliability and resale value, delivering a quiet ride, outstanding fuel economy, and a practical, durable cabin.',
                ],
                'features' => [
                    ['ar' => 'شاشة وسطية تدعم Apple CarPlay', 'en' => 'Touchscreen with Apple CarPlay'],
                    ['ar' => 'مكيف هواء بفتحات خلفية', 'en' => 'Air conditioning with rear vents'],
                    ['ar' => 'فرامل يد كهربائية مع Auto Hold', 'en' => 'Electronic parking brake with Auto Hold'],
                    ['ar' => 'مثبت سرعة', 'en' => 'Cruise control'],
                    ['ar' => 'كاميرا خلفية', 'en' => 'Rearview camera'],
                ],
            ],

            // 7. Toyota Yaris Y 2026
            [
                'slug' => 'toyota-yaris-y-2026',
                'slug_ar' => 'تويوتا-يارس-y-2026',
                'brand' => $toyota,
                'name' => ['ar' => 'تويوتا يارس Y', 'en' => 'Toyota Yaris Y'],
                'model' => 'Yaris',
                'model_ar' => 'يارس',
                'year' => 2026,
                'type' => 'sedan',
                'price' => 62000,
                'installment' => 1199,
                'featured' => false,
                'highlight' => 'none',
                'specs' => [
                    'engine' => '1.3L 4 سلندر',
                    'hp' => '97 حصان',
                    'torque' => '122 نيوتن متر',
                    'gearbox' => 'أوتوماتيك CVT',
                    'drive' => 'دفع أمامي FWD',
                    'fuel' => 'بنزين',
                    'seats' => '5',
                    'acceleration' => '12.5 ثانية (0-100)',
                    'max_speed' => '175 كم/س',
                ],
                'colors' => [$white, $silver, $grey, $red],
                'description' => [
                    'ar' => 'تويوتا يارس Y موديل 2026 سيارة اقتصادية وعملية مثالية للتنقل داخل المدينة. تتميز باستهلاك وقود منخفض جداً وتكلفة صيانة ميسرة مع جودة واعتمادية تويوتا المعروفة.',
                    'en' => 'The 2026 Toyota Yaris Y is an economical, nimble city sedan with exceptionally low fuel consumption, affordable maintenance, and legendary Toyota dependability.',
                ],
                'features' => [
                    ['ar' => 'مصابيح أمامية LED', 'en' => 'LED headlights'],
                    ['ar' => 'نظام صوتي مع Apple CarPlay', 'en' => 'Audio system with Apple CarPlay'],
                    ['ar' => 'مكيف هواء بفتحات خلفية', 'en' => 'Air conditioning with rear vents'],
                    ['ar' => 'حساسات ركن خلفية', 'en' => 'Rear parking sensors'],
                    ['ar' => 'تحكم في الصوت من المقود', 'en' => 'Steering wheel audio controls'],
                ],
            ],

            // 8. Toyota Urban Cruiser Standard 2026
            [
                'slug' => 'toyota-urban-cruiser-standard-2026',
                'slug_ar' => 'تويوتا-اوربان-كروزر-ستاندر-2026',
                'brand' => $toyota,
                'name' => ['ar' => 'تويوتا اوربان كروزر ستاندر', 'en' => 'Toyota Urban Cruiser Standard'],
                'model' => 'Urban Cruiser',
                'model_ar' => 'اوربان كروزر',
                'year' => 2026,
                'type' => 'crossover',
                'price' => 79900,
                'installment' => 1250,
                'featured' => false,
                'highlight' => 'new_arrival',
                'specs' => [
                    'engine' => '1.5L 4 سلندر',
                    'hp' => '101 حصان',
                    'torque' => '135 نيوتن متر',
                    'gearbox' => 'أوتوماتيك 6 سرعات',
                    'drive' => 'دفع أمامي FWD',
                    'fuel' => 'بنزين',
                    'seats' => '5',
                    'acceleration' => '12.0 ثانية (0-100)',
                    'max_speed' => '175 كم/س',
                ],
                'colors' => [$white, $silver, $grey, $blue],
                'description' => [
                    'ar' => 'تويوتا اوربان كروزر ستاندر 2026 كروس أوفر مدمجة بارتفاع مناسب عن الأرض وقيادة مريحة داخل المدينة. تجمع بين العملية واقتصادية الوقود مع اعتمادية تويوتا وقسط شهري منافس.',
                    'en' => 'The 2026 Toyota Urban Cruiser Standard is a practical compact crossover with confident ground clearance, easy city handling, strong fuel economy, and Toyota reliability.',
                ],
                'features' => [
                    ['ar' => 'شاشة وسطية 7 بوصة مع Apple CarPlay', 'en' => '7-inch touchscreen with Apple CarPlay'],
                    ['ar' => 'دخول ذكي وتشغيل بزر', 'en' => 'Smart entry & push-button start'],
                    ['ar' => 'مكيف هواء أوتوماتيكي', 'en' => 'Automatic climate control'],
                    ['ar' => 'إضاءة أمامية LED', 'en' => 'LED headlights'],
                    ['ar' => 'كاميرا خلفية', 'en' => 'Rearview camera'],
                ],
            ],

            // 9. Toyota Camry E 2026
            [
                'slug' => 'toyota-camry-e-2026',
                'slug_ar' => 'تويوتا-كامري-e-2026',
                'brand' => $toyota,
                'name' => ['ar' => 'تويوتا كامري E', 'en' => 'Toyota Camry E'],
                'model' => 'Camry',
                'model_ar' => 'كامري',
                'year' => 2026,
                'type' => 'sedan',
                'price' => 118000,
                'installment' => 1700,
                'featured' => true,
                'highlight' => 'featured',
                'specs' => [
                    'engine' => '2.5L 4 سلندر',
                    'hp' => '201 حصان',
                    'torque' => '240 نيوتن متر',
                    'gearbox' => 'أوتوماتيك 8 سرعات',
                    'drive' => 'دفع أمامي FWD',
                    'fuel' => 'بنزين',
                    'seats' => '5',
                    'acceleration' => '8.4 ثانية (0-100)',
                    'max_speed' => '210 كم/س',
                ],
                'colors' => [$white, $black, $silver, $grey],
                'description' => [
                    'ar' => 'تويوتا كامري E موديل 2026 السيدان العائلية الأكثر ثقة في المملكة، بمحرك 2.5 لتر قوي واقتصادي وناقل حركة 8 سرعات. تصميم أنيق ومقصورة رحبة ومريحة مثالية للمدينة والسفر.',
                    'en' => 'The 2026 Toyota Camry E is Saudi Arabia’s most trusted family sedan, pairing a strong 2.5L engine and 8-speed automatic with a spacious cabin and refined ride.',
                ],
                'features' => [
                    ['ar' => 'شاشة لمس 8 بوصة مع Apple CarPlay', 'en' => '8-inch touchscreen with Apple CarPlay'],
                    ['ar' => 'إضاءة LED أمامية وخلفية', 'en' => 'LED headlights & taillights'],
                    ['ar' => 'مكيف هواء بفتحات خلفية', 'en' => 'Air conditioning with rear vents'],
                    ['ar' => 'مثبت سرعة وتحكم من المقود', 'en' => 'Cruise control & steering wheel controls'],
                    ['ar' => 'حساسات ركن أمامية وخلفية', 'en' => 'Front and rear parking sensors'],
                ],
            ],

            // 10. Kia K3 Standard 2026
            [
                'slug' => 'kia-k3-standard-2026',
                'slug_ar' => 'كيا-k3-ستاندر-2026',
                'brand' => $kia,
                'name' => ['ar' => 'كيا K3 ستاندر', 'en' => 'Kia K3 Standard'],
                'model' => 'K3',
                'model_ar' => 'K3',
                'year' => 2026,
                'type' => 'sedan',
                'price' => 68000,
                'installment' => 1300,
                'featured' => false,
                'highlight' => 'new_arrival',
                'specs' => [
                    'engine' => '1.6L 4 سلندر',
                    'hp' => '123 حصان',
                    'torque' => '154 نيوتن متر',
                    'gearbox' => 'أوتوماتيك 6 سرعات',
                    'drive' => 'دفع أمامي FWD',
                    'fuel' => 'بنزين',
                    'seats' => '5',
                    'acceleration' => '10.8 ثانية (0-100)',
                    'max_speed' => '190 كم/س',
                ],
                'colors' => [$white, $silver, $grey, $black],
                'description' => [
                    'ar' => 'كيا K3 ستاندر 2026 بتصميمها الرياضي الجريء وتقنياتها العصرية تقدم قيمة استثنائية في فئة السيدان المدمجة. مريحة واقتصادية في استهلاك الوقود ومناسبة للاستخدام اليومي.',
                    'en' => 'The 2026 Kia K3 Standard delivers bold sporty styling, modern tech, and strong value in the compact sedan segment, paired with comfortable, fuel-efficient daily driving.',
                ],
                'features' => [
                    ['ar' => 'شاشة وسطية تدعم Apple CarPlay و Android Auto', 'en' => 'Touchscreen with Apple CarPlay & Android Auto'],
                    ['ar' => 'إضاءة نهارية LED', 'en' => 'LED daytime running lights'],
                    ['ar' => 'مكيف هواء بفتحات خلفية', 'en' => 'Air conditioning with rear vents'],
                    ['ar' => 'مثبت سرعة', 'en' => 'Cruise control'],
                    ['ar' => 'حساسات ركن خلفية', 'en' => 'Rear parking sensors'],
                ],
            ],

            // 11. Kia K4 Standard 2026
            [
                'slug' => 'kia-k4-standard-2026',
                'slug_ar' => 'كيا-k4-ستاندر-2026',
                'brand' => $kia,
                'name' => ['ar' => 'كيا K4 ستاندر', 'en' => 'Kia K4 Standard'],
                'model' => 'K4',
                'model_ar' => 'K4',
                'year' => 2026,
                'type' => 'sedan',
                'price' => 79800,
                'installment' => 1419,
                'featured' => false,
                'highlight' => 'new_arrival',
                'specs' => [
                    'engine' => '1.6L 4 سلندر',
                    'hp' => '123 حصان',
                    'torque' => '154 نيوتن متر',
                    'gearbox' => 'أوتوماتيك 6 سرعات',
                    'drive' => 'دفع أمامي FWD',
                    'fuel' => 'بنزين',
                    'seats' => '5',
                    'acceleration' => '10.7 ثانية (0-100)',
                    'max_speed' => '195 كم/س',
                ],
                'colors' => [$white, $black, $grey, $silver],
                'description' => [
                    'ar' => 'كيا K4 ستاندر 2026 الجيل الجديد من سيدان كيا بتصميم فاستباك عصري ومقصورة داخلية رحبة ومجهزة بشاشة بانورامية حديثة. تجمع بين الراحة والأداء الاقتصادي.',
                    'en' => 'The 2026 Kia K4 Standard introduces Kia’s striking next-generation fastback sedan design with a roomy cabin, modern digital displays, and efficient everyday performance.',
                ],
                'features' => [
                    ['ar' => 'شاشة وسطية تدعم Apple CarPlay و Android Auto', 'en' => 'Touchscreen with Apple CarPlay & Android Auto'],
                    ['ar' => 'تصميم فاستباك وإضاءة LED', 'en' => 'Fastback styling & LED lighting'],
                    ['ar' => 'مكيف هواء بفتحات خلفية', 'en' => 'Air conditioning with rear vents'],
                    ['ar' => 'مثبت سرعة وتحكم من المقود', 'en' => 'Cruise control & steering wheel controls'],
                    ['ar' => 'فرامل يد كهربائية مع Auto Hold', 'en' => 'Electronic parking brake with Auto Hold'],
                ],
            ],

            // 12. Kia K5 Standard 2026
            [
                'slug' => 'kia-k5-standard-2026',
                'slug_ar' => 'كيا-k5-ستاندر-2026',
                'brand' => $kia,
                'name' => ['ar' => 'كيا K5 ستاندر', 'en' => 'Kia K5 Standard'],
                'model' => 'K5',
                'model_ar' => 'K5',
                'year' => 2026,
                'type' => 'sedan',
                'price' => 108000,
                'installment' => 1800,
                'featured' => true,
                'highlight' => 'none',
                'specs' => [
                    'engine' => '2.5L 4 سلندر',
                    'hp' => '191 حصان',
                    'torque' => '245 نيوتن متر',
                    'gearbox' => 'أوتوماتيك 8 سرعات',
                    'drive' => 'دفع أمامي FWD',
                    'fuel' => 'بنزين',
                    'seats' => '5',
                    'acceleration' => '8.5 ثانية (0-100)',
                    'max_speed' => '215 كم/س',
                ],
                'colors' => [$white, $black, $grey, $blue],
                'description' => [
                    'ar' => 'كيا K5 ستاندر 2026 سيدان متوسطة الحجم ذات حضور لافت بفضل مصابيحها المميزة وأدائها القوي بمحرك 2.5 لتر. توفر راحة عالية في القيادة ومساحة داخلية سخية للركاب.',
                    'en' => 'The 2026 Kia K5 Standard stands out in the midsize sedan class with signature lighting, a punchy 2.5L engine, refined highway comfort, and generous passenger space.',
                ],
                'features' => [
                    ['ar' => 'شاشة وسطية تدعم Apple CarPlay و Android Auto', 'en' => 'Touchscreen with Apple CarPlay & Android Auto'],
                    ['ar' => 'إضاءة LED أمامية وخلفية', 'en' => 'LED headlights & taillights'],
                    ['ar' => 'مكيف هواء مزدوج المناطق بفتحات خلفية', 'en' => 'Dual-zone AC with rear vents'],
                    ['ar' => 'دخول ذكي وتشغيل عن بُعد', 'en' => 'Smart entry & remote start'],
                    ['ar' => 'فرامل يد كهربائية مع Auto Hold', 'en' => 'Electronic parking brake with Auto Hold'],
                ],
            ],

            // 13. Suzuki Dzire Standard 2026
            [
                'slug' => 'suzuki-dzire-standard-2026',
                'slug_ar' => 'سوزوكي-ديزاير-ستاندر-2026',
                'brand' => $suzuki,
                'name' => ['ar' => 'سوزوكي ديزاير ستاندر', 'en' => 'Suzuki Dzire Standard'],
                'model' => 'Dzire',
                'model_ar' => 'ديزاير',
                'year' => 2026,
                'type' => 'sedan',
                'price' => 52900,
                'installment' => 994,
                'featured' => false,
                'highlight' => 'none',
                'specs' => [
                    'engine' => '1.2L 3 سلندر',
                    'hp' => '82 حصان',
                    'torque' => '112 نيوتن متر',
                    'gearbox' => 'أوتوماتيك CVT',
                    'drive' => 'دفع أمامي FWD',
                    'fuel' => 'بنزين',
                    'seats' => '5',
                    'acceleration' => '13.2 ثانية (0-100)',
                    'max_speed' => '165 كم/س',
                ],
                'colors' => [$white, $silver, $grey, $blue],
                'description' => [
                    'ar' => 'سوزوكي ديزاير ستاندر 2026 من أكثر السيارات اقتصادية في السوق، بقسط شهري أقل من ألف ريال واستهلاك وقود ممتاز. خيار عملي وذكي للمشاوير اليومية.',
                    'en' => 'The 2026 Suzuki Dzire Standard is one of the most economical sedans available, combining a sub-1,000 SAR monthly installment with outstanding fuel efficiency.',
                ],
                'features' => [
                    ['ar' => 'مكيف هواء بفتحات خلفية', 'en' => 'Air conditioning with rear vents'],
                    ['ar' => 'نظام صوتي مع بلوتوث و USB', 'en' => 'Audio system with Bluetooth & USB'],
                    ['ar' => 'حساسات ركن خلفية', 'en' => 'Rear parking sensors'],
                    ['ar' => 'نوافذ كهربائية أمامية وخلفية', 'en' => 'Front and rear power windows'],
                    ['ar' => 'استهلاك وقود منخفض جداً', 'en' => 'Ultra-low fuel consumption'],
                ],
            ],

            // 14. Hyundai i10 Standard 2026
            [
                'slug' => 'hyundai-i10-standard-2026',
                'slug_ar' => 'هيونداي-i10-ستاندر-2026',
                'brand' => $hyundai,
                'name' => ['ar' => 'هيونداي i10 ستاندر', 'en' => 'Hyundai i10 Standard'],
                'model' => 'i10',
                'model_ar' => 'i10',
                'year' => 2026,
                'type' => 'compact',
                'price' => 49800,
                'installment' => 900,
                'featured' => false,
                'highlight' => 'none',
                'specs' => [
                    'engine' => '1.2L 4 سلندر',
                    'hp' => '84 حصان',
                    'torque' => '118 نيوتن متر',
                    'gearbox' => 'أوتوماتيك',
                    'drive' => 'دفع أمامي FWD',
                    'fuel' => 'بنزين',
                    'seats' => '5',
                    'acceleration' => '13.5 ثانية (0-100)',
                    'max_speed' => '165 كم/س',
                ],
                'colors' => [$white, $silver, $grey, $red],
                'description' => [
                    'ar' => 'هيونداي i10 ستاندر 2026 هاتشباك مدمجة مثالية لشوارع المدينة وسهلة الركن والمناورة، مع تكلفة امتلاك وتشغيل منخفضة جداً وجودة تصنيع موثوقة من هيونداي.',
                    'en' => 'The 2026 Hyundai i10 Standard is a nimble compact hatchback ideal for tight city streets and easy parking, backed by very low running costs and Hyundai quality.',
                ],
                'features' => [
                    ['ar' => 'حجم مدمج مثالي للمدينة', 'en' => 'City-friendly compact footprint'],
                    ['ar' => 'نظام صوتي مع بلوتوث و USB', 'en' => 'Audio system with Bluetooth & USB'],
                    ['ar' => 'مكيف هواء عالي الكفاءة', 'en' => 'High-efficiency air conditioning'],
                    ['ar' => 'نوافذ كهربائية', 'en' => 'Power windows'],
                    ['ar' => 'تحكم في الصوت من المقود', 'en' => 'Steering wheel audio controls'],
                ],
            ],

            // 15. Jetour T2 Luxury 2026
            [
                'slug' => 'jetour-t2-luxury-2026',
                'slug_ar' => 'جيتور-t2-لاكجري-2026',
                'brand' => $jetour,
                'name' => ['ar' => 'جيتور T2 لاكجري', 'en' => 'Jetour T2 Luxury'],
                'model' => 'T2',
                'model_ar' => 'T2',
                'year' => 2026,
                'type' => 'suv',
                'price' => 144200,
                'installment' => 2355,
                'featured' => true,
                'highlight' => 'exclusive',
                'full_safety' => true,
                'specs' => [
                    'engine' => '2.0L 4 سلندر تيربو',
                    'hp' => '251 حصان',
                    'torque' => '390 نيوتن متر',
                    'gearbox' => 'دبل كلتش DCT 7 سرعات',
                    'drive' => 'دفع رباعي 4WD',
                    'fuel' => 'بنزين',
                    'seats' => '5',
                    'acceleration' => '8.8 ثانية (0-100)',
                    'max_speed' => '180 كم/س',
                ],
                'colors' => [$black, $white, $green, $beige],
                'description' => [
                    'ar' => 'جيتور T2 لاكجري 2026 أيقونة المغامرة العصرية بتصميم صندوقي جريء وقدرات دفع رباعي حقيقية. محرك 2.0 تيربو بقوة 251 حصان مع مقصورة فاخرة بشاشة 15.6 بوصة وتجهيزات سلامة متقدمة.',
                    'en' => 'The 2026 Jetour T2 Luxury blends rugged boxy SUV styling with real 4WD capability. Powered by a 251 hp 2.0L turbo engine, it features a refined cabin with a 15.6-inch screen and advanced safety tech.',
                ],
                'features' => [
                    ['ar' => 'شاشة وسطية 15.6 بوصة', 'en' => '15.6-inch central touchscreen'],
                    ['ar' => 'سقف بانورامي', 'en' => 'Panoramic sunroof'],
                    ['ar' => 'نظام اختيار أوضاع التضاريس', 'en' => 'Multi-terrain driving modes'],
                    ['ar' => 'مقاعد جلدية كهربائية', 'en' => 'Power leather seats'],
                    ['ar' => 'نظام صوتي فاخر وشاحن لاسلكي', 'en' => 'Premium audio & wireless charger'],
                ],
            ],

            // 16. MG 5 Standard Plus 2026
            [
                'slug' => 'mg-5-standard-plus-2026',
                'slug_ar' => 'ام-جي-5-ستاندر-مطور-2026',
                'brand' => $mg,
                'name' => ['ar' => 'MG 5 ستاندر مطور', 'en' => 'MG 5 Standard Plus'],
                'model' => 'MG 5',
                'model_ar' => 'MG 5',
                'year' => 2026,
                'type' => 'sedan',
                'price' => 54000,
                'installment' => 930,
                'featured' => false,
                'highlight' => 'none',
                'specs' => [
                    'engine' => '1.5L 4 سلندر',
                    'hp' => '118 حصان',
                    'torque' => '150 نيوتن متر',
                    'gearbox' => 'أوتوماتيك CVT',
                    'drive' => 'دفع أمامي FWD',
                    'fuel' => 'بنزين',
                    'seats' => '5',
                    'acceleration' => '11.5 ثانية (0-100)',
                    'max_speed' => '180 كم/س',
                ],
                'colors' => [$white, $silver, $grey, $black],
                'description' => [
                    'ar' => 'إم جي 5 ستاندر مطور 2026 تقدم واحدة من أفضل معادلات القيمة مقابل السعر في فئة السيدان، مع مقصورة واسعة وتجهيزات تقنية مريحة وقسط شهري ميسّر.',
                    'en' => 'The 2026 MG 5 Standard Plus offers standout value in the sedan market, combining a spacious cabin, convenient modern features, and a budget-friendly monthly payment.',
                ],
                'features' => [
                    ['ar' => 'شاشة وسطية 10.1 بوصة', 'en' => '10.1-inch infotainment touchscreen'],
                    ['ar' => 'دعم Apple CarPlay و Android Auto', 'en' => 'Apple CarPlay & Android Auto'],
                    ['ar' => 'مثبت سرعة', 'en' => 'Cruise control'],
                    ['ar' => 'كاميرا خلفية وحساسات ركن', 'en' => 'Rear camera & parking sensors'],
                    ['ar' => 'إضاءة أمامية LED', 'en' => 'LED headlights'],
                ],
            ],

            // 17. MG ZS Standard 2026
            [
                'slug' => 'mg-zs-standard-2026',
                'slug_ar' => 'ام-جي-zs-ستاندر-2026',
                'brand' => $mg,
                'name' => ['ar' => 'MG ZS ستاندر', 'en' => 'MG ZS Standard'],
                'model' => 'ZS',
                'model_ar' => 'ZS',
                'year' => 2026,
                'type' => 'crossover',
                'price' => 67000,
                'installment' => 1117,
                'featured' => false,
                'highlight' => 'none',
                'specs' => [
                    'engine' => '1.5L 4 سلندر',
                    'hp' => '112 حصان',
                    'torque' => '150 نيوتن متر',
                    'gearbox' => 'أوتوماتيك CVT',
                    'drive' => 'دفع أمامي FWD',
                    'fuel' => 'بنزين',
                    'seats' => '5',
                    'acceleration' => '11.9 ثانية (0-100)',
                    'max_speed' => '175 كم/س',
                ],
                'colors' => [$white, $silver, $grey, $red],
                'description' => [
                    'ar' => 'إم جي ZS ستاندر 2026 كروس أوفر عائلية مدمجة تجمع بين التصميم العصري والمساحة الداخلية العملية، مع تجهيزات مريحة وسعر منافس في فئتها.',
                    'en' => 'The 2026 MG ZS Standard is a stylish compact crossover offering practical interior space, everyday comfort features, and very competitive pricing.',
                ],
                'features' => [
                    ['ar' => 'شاشة وسطية تدعم Apple CarPlay و Android Auto', 'en' => 'Touchscreen with Apple CarPlay & Android Auto'],
                    ['ar' => 'مثبت سرعة', 'en' => 'Cruise control'],
                    ['ar' => 'إضاءة نهارية LED', 'en' => 'LED daytime running lights'],
                    ['ar' => 'كاميرا خلفية', 'en' => 'Rearview camera'],
                    ['ar' => 'جنوط ألمنيوم', 'en' => 'Alloy wheels'],
                ],
            ],

            // 18. BAW 212 Adventure 2026
            [
                'slug' => 'baw-212-adventure-2026',
                'slug_ar' => 'باو-212-ادفنشر-2026',
                'brand' => $baw,
                'name' => ['ar' => 'باو 212 ادفنشر', 'en' => 'BAW 212 Adventure'],
                'model' => '212',
                'model_ar' => '212',
                'year' => 2026,
                'type' => 'suv',
                'price' => 111000,
                'installment' => 1917,
                'featured' => true,
                'highlight' => 'new_arrival',
                'specs' => [
                    'engine' => '2.0L 4 سلندر تيربو',
                    'hp' => '248 حصان',
                    'torque' => '410 نيوتن متر',
                    'gearbox' => 'أوتوماتيك 8 سرعات',
                    'drive' => 'دفع رباعي 4WD',
                    'fuel' => 'بنزين',
                    'seats' => '5',
                    'acceleration' => '9.5 ثانية (0-100)',
                    'max_speed' => '170 كم/س',
                ],
                'colors' => [$green, $beige, $black, $white],
                'description' => [
                    'ar' => 'باو 212 ادفنشر 2026 سيارة دفع رباعي كلاسيكية الطابع مجهزة لمغامرات البر والطرق الوعرة. تأتي بمحرك 2.0 تيربو قوي وعزم 410 نيوتن متر مع ناقل حركة 8 سرعات.',
                    'en' => 'The 2026 BAW 212 Adventure brings classic rugged off-road character together with a strong 2.0L turbo engine producing 410 Nm of torque and an 8-speed automatic gearbox.',
                ],
                'features' => [
                    ['ar' => 'نظام دفع رباعي مخصص للطرق الوعرة', 'en' => 'Off-road 4WD drivetrain'],
                    ['ar' => 'شاشة وسطية 12.3 بوصة', 'en' => '12.3-inch infotainment screen'],
                    ['ar' => 'أوضاع قيادة متعددة للرمال والصخور', 'en' => 'Sand & rock terrain modes'],
                    ['ar' => 'إضاءة أمامية LED دائرية كلاسيكية', 'en' => 'Classic round LED headlights'],
                    ['ar' => 'مكيف هواء بفتحات خلفية', 'en' => 'Air conditioning with rear vents'],
                ],
            ],

            // 19. Toyota Veloz Standard 2026
            [
                'slug' => 'toyota-veloz-standard-2026',
                'slug_ar' => 'تويوتا-فيلوز-ستاندر-2026',
                'brand' => $toyota,
                'name' => ['ar' => 'تويوتا فيلوز ستاندر', 'en' => 'Toyota Veloz Standard'],
                'model' => 'Veloz',
                'model_ar' => 'فيلوز',
                'year' => 2026,
                'type' => 'suv',
                'price' => 84000,
                'installment' => 1499,
                'featured' => false,
                'highlight' => 'none',
                'specs' => [
                    'engine' => '1.5L 4 سلندر',
                    'hp' => '105 حصان',
                    'torque' => '138 نيوتن متر',
                    'gearbox' => 'أوتوماتيك CVT',
                    'drive' => 'دفع أمامي FWD',
                    'fuel' => 'بنزين',
                    'seats' => '7',
                    'acceleration' => '12.8 ثانية (0-100)',
                    'max_speed' => '175 كم/س',
                ],
                'colors' => [$white, $silver, $grey, $black],
                'description' => [
                    'ar' => 'تويوتا فيلوز ستاندر 2026 سيارة عائلية عملية تتسع لـ 7 ركاب بمقصورة مرنة ومريحة. خيار اقتصادي ممتاز للعائلات الباحثة عن مساحة واسعة واعتمادية تويوتا.',
                    'en' => 'The 2026 Toyota Veloz Standard is a practical 7-seater family vehicle with a flexible cabin, smart storage, and Toyota’s renowned fuel economy and reliability.',
                ],
                'features' => [
                    ['ar' => '7 مقاعد قابلة للطي والتشكيل', 'en' => '7 flexible folding seats'],
                    ['ar' => 'شاشة وسطية مع Apple CarPlay و Android Auto', 'en' => 'Touchscreen with Apple CarPlay & Android Auto'],
                    ['ar' => 'تكييف خلفي مستقل للسقف', 'en' => 'Rear roof-mounted AC vents'],
                    ['ar' => 'فرامل يد كهربائية مع Auto Hold', 'en' => 'Electronic parking brake with Auto Hold'],
                    ['ar' => 'إضاءة أمامية LED', 'en' => 'LED headlights'],
                ],
            ],

            // 20. Chery Arrizo 5 Standard 2027
            [
                'slug' => 'chery-arrizo-5-standard-2027',
                'slug_ar' => 'شيري-اريزو-5-ستاندر-2027',
                'brand' => $chery,
                'name' => ['ar' => 'شيري اريزو 5 ستاندر', 'en' => 'Chery Arrizo 5 Standard'],
                'model' => 'Arrizo 5',
                'model_ar' => 'اريزو 5',
                'year' => 2027,
                'type' => 'sedan',
                'price' => 44500,
                'installment' => 830,
                'featured' => false,
                'highlight' => 'none',
                'specs' => [
                    'engine' => '1.5L 4 سلندر',
                    'hp' => '114 حصان',
                    'torque' => '141 نيوتن متر',
                    'gearbox' => 'أوتوماتيك CVT',
                    'drive' => 'دفع أمامي FWD',
                    'fuel' => 'بنزين',
                    'seats' => '5',
                    'acceleration' => '12.0 ثانية (0-100)',
                    'max_speed' => '180 كم/س',
                ],
                'colors' => [$white, $silver, $grey, $black],
                'description' => [
                    'ar' => 'شيري اريزو 5 ستاندر موديل 2027 الخيار الأوفر سعراً وقسطاً بين السيارات الجديدة، مع تصميم أنيق ومقصورة مريحة تلبي احتياجات التنقل اليومي بكل سهولة.',
                    'en' => 'The 2027 Chery Arrizo 5 Standard is the most affordable new sedan in our lineup, offering sleek styling, a comfortable cabin, and reliable everyday transport.',
                ],
                'features' => [
                    ['ar' => 'شاشة وسطية تدعم البلوتوث والربط بالهاتف', 'en' => 'Touchscreen with Bluetooth & smartphone link'],
                    ['ar' => 'مثبت سرعة', 'en' => 'Cruise control'],
                    ['ar' => 'حساسات ركن خلفية', 'en' => 'Rear parking sensors'],
                    ['ar' => 'مكيف هواء بفتحات خلفية', 'en' => 'Air conditioning with rear vents'],
                    ['ar' => 'إضاءة نهارية LED', 'en' => 'LED daytime running lights'],
                ],
            ],

            // 21. Soueast S06 Standard 2026
            [
                'slug' => 'soueast-s06-standard-2026',
                'slug_ar' => 'ساوايست-s06-ستاندر-2026',
                'brand' => $soueast,
                'name' => ['ar' => 'ساوايست S06 ستاندر', 'en' => 'Soueast S06 Standard'],
                'model' => 'S06',
                'model_ar' => 'S06',
                'year' => 2026,
                'type' => 'crossover',
                'price' => 79900,
                'installment' => 1250,
                'featured' => false,
                'highlight' => 'new_arrival',
                'specs' => [
                    'engine' => '1.5L 4 سلندر تيربو',
                    'hp' => '156 حصان',
                    'torque' => '230 نيوتن متر',
                    'gearbox' => 'دبل كلتش DCT 6 سرعات',
                    'drive' => 'دفع أمامي FWD',
                    'fuel' => 'بنزين',
                    'seats' => '5',
                    'acceleration' => '9.8 ثانية (0-100)',
                    'max_speed' => '190 كم/س',
                ],
                'colors' => [$white, $black, $grey, $silver],
                'description' => [
                    'ar' => 'ساوايست S06 ستاندر 2026 كروس أوفر رياضية بتصميم مستقبلي ومحرك تيربو نشيط. توفر مقصورة عصرية مجهزة بشاشة كبيرة وتقنيات حديثة بسعر منافس.',
                    'en' => 'The 2026 Soueast S06 Standard is a sharp, futuristic crossover powered by a lively 1.5L turbo engine, featuring a modern screen-first cabin at an attractive price.',
                ],
                'features' => [
                    ['ar' => 'شاشة وسطية كبيرة عالية الدقة', 'en' => 'Large HD central touchscreen'],
                    ['ar' => 'مصابيح LED أمامية وخلفية', 'en' => 'LED headlights & taillights'],
                    ['ar' => 'دخول ذكي وتشغيل بزر', 'en' => 'Smart entry & push-button start'],
                    ['ar' => 'مثبت سرعة', 'en' => 'Cruise control'],
                    ['ar' => 'فرامل يد كهربائية مع Auto Hold', 'en' => 'Electronic parking brake with Auto Hold'],
                ],
            ],

            // 22. Soueast S09 Standard 2026
            [
                'slug' => 'soueast-s09-standard-2026',
                'slug_ar' => 'ساوايست-s09-ستاندر-2026',
                'brand' => $soueast,
                'name' => ['ar' => 'ساوايست S09 ستاندر', 'en' => 'Soueast S09 Standard'],
                'model' => 'S09',
                'model_ar' => 'S09',
                'year' => 2026,
                'type' => 'suv',
                'price' => 93500,
                'installment' => 1500,
                'featured' => false,
                'highlight' => 'none',
                'specs' => [
                    'engine' => '1.6L 4 سلندر تيربو',
                    'hp' => '197 حصان',
                    'torque' => '290 نيوتن متر',
                    'gearbox' => 'دبل كلتش DCT 7 سرعات',
                    'drive' => 'دفع أمامي FWD',
                    'fuel' => 'بنزين',
                    'seats' => '7',
                    'acceleration' => '9.2 ثانية (0-100)',
                    'max_speed' => '195 كم/س',
                ],
                'colors' => [$white, $black, $grey, $blue],
                'description' => [
                    'ar' => 'ساوايست S09 ستاندر 2026 SUV عائلية فسيحة بـ 7 مقاعد وتصميم فاخر. تأتي بمحرك 1.6 تيربو قوي بقوة 197 حصان وتجهيزات راحة وتقنية تلبي تطلعات العائلة.',
                    'en' => 'The 2026 Soueast S09 Standard is a spacious 7-seater family SUV with bold styling, a 197 hp 1.6L turbo engine, and generous cabin technology.',
                ],
                'features' => [
                    ['ar' => '7 مقاعد رحبة للعائلة', 'en' => 'Spacious 7-seat layout'],
                    ['ar' => 'شاشة وسطية كبيرة 15.6 بوصة', 'en' => 'Large 15.6-inch touchscreen'],
                    ['ar' => 'مكيف هواء بفتحات خلفية', 'en' => 'Air conditioning with rear vents'],
                    ['ar' => 'دخول ذكي وتشغيل بزر', 'en' => 'Smart entry & push-button start'],
                    ['ar' => 'فرامل يد كهربائية مع Auto Hold', 'en' => 'Electronic parking brake with Auto Hold'],
                ],
            ],

            // 23. Ford Territory Ambiente 2026
            [
                'slug' => 'ford-territory-ambiente-2026',
                'slug_ar' => 'فورد-تريتوري-امبيانتي-2026',
                'brand' => $ford,
                'name' => ['ar' => 'فورد تريتوري امبيانتي', 'en' => 'Ford Territory Ambiente'],
                'model' => 'Territory',
                'model_ar' => 'تريتوري',
                'year' => 2026,
                'type' => 'suv',
                'price' => 95400,
                'installment' => 1550,
                'featured' => true,
                'highlight' => 'trending',
                'specs' => [
                    'engine' => '1.8L EcoBoost تيربو',
                    'hp' => '190 حصان',
                    'torque' => '320 نيوتن متر',
                    'gearbox' => 'أوتوماتيك 7 سرعات',
                    'drive' => 'دفع أمامي FWD',
                    'fuel' => 'بنزين',
                    'seats' => '5',
                    'acceleration' => '8.5 ثانية (0-100)',
                    'max_speed' => '180 كم/س',
                ],
                'colors' => [$white, $black, $grey, $blue],
                'description' => [
                    'ar' => 'فورد تريتوري امبيانتي 2026 SUV عائلية عصرية بمحرك EcoBoost تيربو بقوة 190 حصان وعزم 320 نيوتن متر. تتميز بمقصورة واسعة وهادئة وشاشات رقمية أنيقة مع ضمان فورد الموثوق.',
                    'en' => 'The 2026 Ford Territory Ambiente delivers refined family SUV comfort with a punchy 190 hp 1.8L EcoBoost turbo engine, quiet spacious interior, and sleek digital displays.',
                ],
                'features' => [
                    ['ar' => 'شاشة وسطية 12 بوصة تدعم Apple CarPlay', 'en' => '12-inch touchscreen with Apple CarPlay'],
                    ['ar' => 'محرك EcoBoost تيربو اقتصادي وقوي', 'en' => 'EcoBoost turbo powertrain'],
                    ['ar' => 'إضاءة LED أمامية وخلفية', 'en' => 'LED headlights & taillights'],
                    ['ar' => 'مكيف هواء بفتحات خلفية', 'en' => 'Air conditioning with rear vents'],
                    ['ar' => 'دخول ذكي وتشغيل بزر', 'en' => 'Smart entry & push-button start'],
                ],
            ],

            // 24. GMC Sierra Standard 2026
            [
                'slug' => 'gmc-sierra-standard-2026',
                'slug_ar' => 'gmc-سييرا-ستاندر-2026',
                'brand' => $gmc,
                'name' => ['ar' => 'GMC سييرا ستاندر', 'en' => 'GMC Sierra Standard'],
                'model' => 'Sierra',
                'model_ar' => 'سييرا',
                'year' => 2026,
                'type' => 'pickup',
                'price' => 185000,
                'installment' => 2300,
                'featured' => true,
                'highlight' => 'exclusive',
                'full_safety' => true,
                'specs' => [
                    'engine' => '5.3L V8',
                    'hp' => '355 حصان',
                    'torque' => '519 نيوتن متر',
                    'gearbox' => 'أوتوماتيك 10 سرعات',
                    'drive' => 'دفع رباعي 4WD',
                    'fuel' => 'بنزين',
                    'seats' => '5',
                    'acceleration' => '7.0 ثانية (0-100)',
                    'max_speed' => '180 كم/س',
                ],
                'colors' => [$white, $black, $silver, $grey],
                'description' => [
                    'ar' => 'جي إم سي سييرا ستاندر 2026 شاحنة بيك آب أمريكية أصيلة بمحرك V8 سعة 5.3 لتر بقوة 355 حصان وناقل حركة من 10 سرعات. مصممة للعمل الشاق والبر والرحلات الطويلة بثبات وهيبة استثنائية.',
                    'en' => 'The 2026 GMC Sierra Standard is a full-size American pickup driven by a 355 hp 5.3L V8 and 10-speed automatic with 4WD—built for heavy work, desert trails, and long highway runs.',
                ],
                'features' => [
                    ['ar' => 'نظام دفع رباعي 4WD', 'en' => '4WD drivetrain'],
                    ['ar' => 'شاشة وسطية تدعم Apple CarPlay و Android Auto', 'en' => 'Touchscreen with Apple CarPlay & Android Auto'],
                    ['ar' => 'صندوق خلفي واسع بباب عملي', 'en' => 'Spacious cargo bed'],
                    ['ar' => 'إضاءة أمامية LED', 'en' => 'LED headlights'],
                    ['ar' => 'كاميرا خلفية ومساعد سحب', 'en' => 'Rearview camera & trailering assist'],
                ],
            ],

            // 25. Kia Pegas Standard 2026
            [
                'slug' => 'kia-pegas-standard-2026',
                'slug_ar' => 'كيا-بيجاس-ستاندر-2026',
                'brand' => $kia,
                'name' => ['ar' => 'كيا بيجاس ستاندر', 'en' => 'Kia Pegas Standard'],
                'model' => 'Pegas',
                'model_ar' => 'بيجاس',
                'year' => 2026,
                'type' => 'sedan',
                'price' => 48825,
                'installment' => 919,
                'featured' => false,
                'highlight' => 'none',
                'specs' => [
                    'engine' => '1.4L 4 سلندر',
                    'hp' => '95 حصان',
                    'torque' => '132 نيوتن متر',
                    'gearbox' => 'أوتوماتيك 4 سرعات',
                    'drive' => 'دفع أمامي FWD',
                    'fuel' => 'بنزين',
                    'seats' => '5',
                    'acceleration' => '12.2 ثانية (0-100)',
                    'max_speed' => '170 كم/س',
                ],
                'colors' => [$white, $silver, $grey, $blue],
                'description' => [
                    'ar' => 'كيا بيجاس ستاندر 2026 سيدان اقتصادية موثوقة بسعر ممتاز وقسط شهري ميسّر، مثالية للاستخدام اليومي والمشاوير داخل المدينة بصيانة بسيطة ومصاريف تشغيل منخفضة.',
                    'en' => 'The 2026 Kia Pegas Standard is a dependable budget sedan with low monthly payments, simple maintenance, and great fuel economy for daily city commutes.',
                ],
                'features' => [
                    ['ar' => 'شاشة وسطية 7 بوصة', 'en' => '7-inch touchscreen'],
                    ['ar' => 'نظام صوتي مع بلوتوث و USB', 'en' => 'Audio system with Bluetooth & USB'],
                    ['ar' => 'مكيف هواء عالي الكفاءة', 'en' => 'High-efficiency air conditioning'],
                    ['ar' => 'حساسات ركن خلفية', 'en' => 'Rear parking sensors'],
                    ['ar' => 'تحكم في الصوت من المقود', 'en' => 'Steering wheel audio controls'],
                ],
            ],

            // 26. Hyundai Tucson Standard 2026
            [
                'slug' => 'hyundai-tucson-standard-2026',
                'slug_ar' => 'هيونداي-توسان-ستاندر-2026',
                'brand' => $hyundai,
                'name' => ['ar' => 'هيونداي توسان ستاندر', 'en' => 'Hyundai Tucson Standard'],
                'model' => 'Tucson',
                'model_ar' => 'توسان',
                'year' => 2026,
                'type' => 'suv',
                'price' => 104000,
                'installment' => 1820,
                'featured' => true,
                'highlight' => 'featured',
                'specs' => [
                    'engine' => '2.0L 4 سلندر',
                    'hp' => '156 حصان',
                    'torque' => '192 نيوتن متر',
                    'gearbox' => 'أوتوماتيك 6 سرعات',
                    'drive' => 'دفع أمامي FWD',
                    'fuel' => 'بنزين',
                    'seats' => '5',
                    'acceleration' => '10.6 ثانية (0-100)',
                    'max_speed' => '186 كم/س',
                ],
                'colors' => [$white, $black, $silver, $grey],
                'description' => [
                    'ar' => 'هيونداي توسان ستاندر 2026 من أبرز سيارات الـ SUV العائلية بتصميمها الجريء ومقصورتها الواسعة والمريحة. تجمع بين العملية والتقنيات الحديثة مع اعتمادية عالية.',
                    'en' => 'The 2026 Hyundai Tucson Standard is a standout family SUV with bold modern styling, a spacious comfortable cabin, and reliable everyday performance.',
                ],
                'features' => [
                    ['ar' => 'شاشة وسطية تدعم Apple CarPlay و Android Auto', 'en' => 'Touchscreen with Apple CarPlay & Android Auto'],
                    ['ar' => 'إضاءة LED نهارية وأمامية', 'en' => 'LED headlights & DRLs'],
                    ['ar' => 'مكيف هواء بفتحات خلفية', 'en' => 'Air conditioning with rear vents'],
                    ['ar' => 'فرامل يد كهربائية مع Auto Hold', 'en' => 'Electronic parking brake with Auto Hold'],
                    ['ar' => 'مثبت سرعة وتحكم من المقود', 'en' => 'Cruise control & steering wheel controls'],
                ],
            ],

            // 27. Kia Sportage Standard 2026
            [
                'slug' => 'kia-sportage-standard-2026',
                'slug_ar' => 'كيا-سبورتاج-ستاندر-2026',
                'brand' => $kia,
                'name' => ['ar' => 'كيا سبورتاج ستاندر', 'en' => 'Kia Sportage Standard'],
                'model' => 'Sportage',
                'model_ar' => 'سبورتاج',
                'year' => 2026,
                'type' => 'suv',
                'price' => 91700,
                'installment' => 1550,
                'featured' => false,
                'highlight' => 'none',
                'specs' => [
                    'engine' => '2.0L 4 سلندر',
                    'hp' => '156 حصان',
                    'torque' => '192 نيوتن متر',
                    'gearbox' => 'أوتوماتيك 6 سرعات',
                    'drive' => 'دفع أمامي FWD',
                    'fuel' => 'بنزين',
                    'seats' => '5',
                    'acceleration' => '10.6 ثانية (0-100)',
                    'max_speed' => '186 كم/س',
                ],
                'colors' => [$white, $black, $grey, $silver],
                'description' => [
                    'ar' => 'كيا سبورتاج ستاندر 2026 كروس أوفر عائلية متكاملة تجمع بين الحضور القوي والمساحة الداخلية الواسعة وجودة التصنيع الممتازة. خيار متوازن للعمل والعائلة.',
                    'en' => 'The 2026 Kia Sportage Standard delivers commanding SUV design, generous family room, and solid build quality—an ideal balance for work and weekend travel.',
                ],
                'features' => [
                    ['ar' => 'شاشة وسطية تدعم Apple CarPlay و Android Auto', 'en' => 'Touchscreen with Apple CarPlay & Android Auto'],
                    ['ar' => 'مصابيح أمامية LED', 'en' => 'LED headlights'],
                    ['ar' => 'مكيف هواء بفتحات خلفية', 'en' => 'Air conditioning with rear vents'],
                    ['ar' => 'مثبت سرعة', 'en' => 'Cruise control'],
                    ['ar' => 'حساسات ركن أمامية وخلفية', 'en' => 'Front and rear parking sensors'],
                ],
            ],

            // 28. Kia Sonet Standard 2026
            [
                'slug' => 'kia-sonet-standard-2026',
                'slug_ar' => 'كيا-سونيت-ستاندر-2026',
                'brand' => $kia,
                'name' => ['ar' => 'كيا سونيت ستاندر', 'en' => 'Kia Sonet Standard'],
                'model' => 'Sonet',
                'model_ar' => 'سونيت',
                'year' => 2026,
                'type' => 'crossover',
                'price' => 75000,
                'installment' => 1330,
                'featured' => false,
                'highlight' => 'none',
                'specs' => [
                    'engine' => '1.5L 4 سلندر',
                    'hp' => '115 حصان',
                    'torque' => '144 نيوتن متر',
                    'gearbox' => 'أوتوماتيك CVT',
                    'drive' => 'دفع أمامي FWD',
                    'fuel' => 'بنزين',
                    'seats' => '5',
                    'acceleration' => '11.8 ثانية (0-100)',
                    'max_speed' => '175 كم/س',
                ],
                'colors' => [$white, $grey, $silver, $red],
                'description' => [
                    'ar' => 'كيا سونيت ستاندر 2026 كروس أوفر شبابية أنيقة بارتفاع مريح عن الأرض وتكاليف تشغيل اقتصادية. مثالية للتنقل اليومي في المدينة بفضل حجمها العملي.',
                    'en' => 'The 2026 Kia Sonet Standard is a stylish compact crossover with confident ground clearance and economical running costs—made for agile daily city driving.',
                ],
                'features' => [
                    ['ar' => 'شاشة وسطية 8 بوصة', 'en' => '8-inch infotainment screen'],
                    ['ar' => 'دعم Apple CarPlay و Android Auto', 'en' => 'Apple CarPlay & Android Auto'],
                    ['ar' => 'مكيف هواء بفتحات خلفية', 'en' => 'Air conditioning with rear vents'],
                    ['ar' => 'كاميرا خلفية وحساسات ركن', 'en' => 'Rear camera & parking sensors'],
                    ['ar' => 'مثبت سرعة', 'en' => 'Cruise control'],
                ],
            ],

            // 29. Hyundai Kona Standard 2026
            [
                'slug' => 'hyundai-kona-standard-2026',
                'slug_ar' => 'هيونداي-كونا-ستاندر-2026',
                'brand' => $hyundai,
                'name' => ['ar' => 'هيونداي كونا ستاندر', 'en' => 'Hyundai Kona Standard'],
                'model' => 'Kona',
                'model_ar' => 'كونا',
                'year' => 2026,
                'type' => 'crossover',
                'price' => 89000,
                'installment' => 1390,
                'featured' => false,
                'highlight' => 'new_arrival',
                'specs' => [
                    'engine' => '2.0L 4 سلندر',
                    'hp' => '149 حصان',
                    'torque' => '179 نيوتن متر',
                    'gearbox' => 'أوتوماتيك CVT',
                    'drive' => 'دفع أمامي FWD',
                    'fuel' => 'بنزين',
                    'seats' => '5',
                    'acceleration' => '10.2 ثانية (0-100)',
                    'max_speed' => '190 كم/س',
                ],
                'colors' => [$white, $black, $grey, $blue],
                'description' => [
                    'ar' => 'هيونداي كونا ستاندر 2026 بتصميمها المستقبلي اللافت ومقصورتها الذكية تقدم تجربة قيادة ممتعة واقتصادية في فئة الكروس أوفر المدمجة.',
                    'en' => 'The 2026 Hyundai Kona Standard features futuristic exterior styling, a smart roomy cabin, and smooth, economical performance in the compact crossover class.',
                ],
                'features' => [
                    ['ar' => 'شاشة وسطية كبيرة مع Apple CarPlay و Android Auto', 'en' => 'Large touchscreen with Apple CarPlay & Android Auto'],
                    ['ar' => 'إضاءة LED أمامية متصلة', 'en' => 'Seamless Horizon LED lighting'],
                    ['ar' => 'مكيف هواء بفتحات خلفية', 'en' => 'Air conditioning with rear vents'],
                    ['ar' => 'فرامل يد كهربائية مع Auto Hold', 'en' => 'Electronic parking brake with Auto Hold'],
                    ['ar' => 'مثبت سرعة', 'en' => 'Cruise control'],
                ],
            ],

            // 30. Hyundai Azera Standard 2026
            // NOTE: CSV listed cash_price as "14500" with installment "2260" (missing trailing zero); corrected to 145000.
            [
                'slug' => 'hyundai-azera-standard-2026',
                'slug_ar' => 'هيونداي-ازيرا-ستاندر-2026',
                'brand' => $hyundai,
                'name' => ['ar' => 'هيونداي ازيرا ستاندر', 'en' => 'Hyundai Azera Standard'],
                'model' => 'Azera',
                'model_ar' => 'ازيرا',
                'year' => 2026,
                'type' => 'sedan',
                'price' => 145000,
                'installment' => 2260,
                'featured' => true,
                'highlight' => 'exclusive',
                'full_safety' => true,
                'specs' => [
                    'engine' => '3.5L V6',
                    'hp' => '300 حصان',
                    'torque' => '359 نيوتن متر',
                    'gearbox' => 'أوتوماتيك 8 سرعات',
                    'drive' => 'دفع أمامي FWD',
                    'fuel' => 'بنزين',
                    'seats' => '5',
                    'acceleration' => '7.4 ثانية (0-100)',
                    'max_speed' => '230 كم/س',
                ],
                'colors' => [$black, $white, $silver, $grey],
                'description' => [
                    'ar' => 'هيونداي ازيرا ستاندر 2026 قمة الفخامة والراحة في فئة السيدان الكبيرة، بمحرك V6 سعة 3.5 لتر بقوة 300 حصان ومقصورة فسيحة معزولة صوتياً بشاشات بانورامية مزدوجة.',
                    'en' => 'The 2026 Hyundai Azera Standard delivers flagship sedan luxury and poise, driven by a smooth 300 hp 3.5L V6 with a whisper-quiet cabin and dual panoramic displays.',
                ],
                'features' => [
                    ['ar' => 'محرك V6 سعة 3.5 لتر بقوة 300 حصان', 'en' => '300 hp 3.5L V6 engine'],
                    ['ar' => 'شاشتان بانوراميتان 12.3 بوصة', 'en' => 'Dual 12.3-inch panoramic displays'],
                    ['ar' => 'مقاعد جلدية فاخرة بتحكم كهربائي', 'en' => 'Power luxury leather seats'],
                    ['ar' => 'سقف بانورامي', 'en' => 'Panoramic sunroof'],
                    ['ar' => 'إضاءة LED أمامية متصلة ومحيطية داخلية', 'en' => 'Full-width LED & ambient cabin lighting'],
                ],
            ],

            // 31. Hyundai Creta Standard Plus 2026
            [
                'slug' => 'hyundai-creta-standard-plus-2026',
                'slug_ar' => 'هيونداي-كريتا-ستاندر-بلس-2026',
                'brand' => $hyundai,
                'name' => ['ar' => 'هيونداي كريتا ستاندر بلس', 'en' => 'Hyundai Creta Standard Plus'],
                'model' => 'Creta',
                'model_ar' => 'كريتا',
                'year' => 2026,
                'type' => 'crossover',
                'price' => 91000,
                'installment' => 1420,
                'featured' => false,
                'highlight' => 'none',
                'specs' => [
                    'engine' => '1.5L 4 سلندر',
                    'hp' => '115 حصان',
                    'torque' => '144 نيوتن متر',
                    'gearbox' => 'أوتوماتيك CVT',
                    'drive' => 'دفع أمامي FWD',
                    'fuel' => 'بنزين',
                    'seats' => '5',
                    'acceleration' => '11.8 ثانية (0-100)',
                    'max_speed' => '175 كم/س',
                ],
                'colors' => [$white, $black, $grey, $silver],
                'description' => [
                    'ar' => 'هيونداي كريتا ستاندر بلس 2026 كروس أوفر عائلية عملية ومحبوبة بتصميمها العصري واقتصاديتها الممتازة. توفر راحة عالية في التنقل اليومي وتجهيزات متوازنة.',
                    'en' => 'The 2026 Hyundai Creta Standard Plus is a popular practical crossover blending updated styling, strong fuel efficiency, and balanced everyday comfort features.',
                ],
                'features' => [
                    ['ar' => 'شاشة وسطية 8 بوصة مع Apple CarPlay', 'en' => '8-inch touchscreen with Apple CarPlay'],
                    ['ar' => 'مصابيح أمامية LED', 'en' => 'LED headlights'],
                    ['ar' => 'مكيف هواء بفتحات خلفية', 'en' => 'Air conditioning with rear vents'],
                    ['ar' => 'فرامل يد كهربائية مع Auto Hold', 'en' => 'Electronic parking brake with Auto Hold'],
                    ['ar' => 'دخول ذكي وتشغيل بزر', 'en' => 'Smart entry & push-button start'],
                ],
            ],

            // 32. Geely Coolray Standard 2026
            [
                'slug' => 'geely-coolray-standard-2026',
                'slug_ar' => 'جيلي-كولراي-ستاندر-2026',
                'brand' => $geely,
                'name' => ['ar' => 'جيلي كولراي ستاندر', 'en' => 'Geely Coolray Standard'],
                'model' => 'Coolray',
                'model_ar' => 'كولراي',
                'year' => 2026,
                'type' => 'crossover',
                'price' => 63000,
                'installment' => 1099,
                'featured' => false,
                'highlight' => 'trending',
                'specs' => [
                    'engine' => '1.5L 4 سلندر تيربو',
                    'hp' => '172 حصان',
                    'torque' => '290 نيوتن متر',
                    'gearbox' => 'دبل كلتش DCT 7 سرعات',
                    'drive' => 'دفع أمامي FWD',
                    'fuel' => 'بنزين',
                    'seats' => '5',
                    'acceleration' => '7.6 ثانية (0-100)',
                    'max_speed' => '200 كم/س',
                ],
                'colors' => [$white, $grey, $silver, $red],
                'description' => [
                    'ar' => 'جيلي كولراي ستاندر 2026 كروس أوفر شبابية سريعة بمحرك 1.5 تيربو بقوة 172 حصان وتسارع قوي، تجمع بين التصميم الرياضي والسعر المنافس جداً.',
                    'en' => 'The 2026 Geely Coolray Standard is a spirited compact crossover with a 172 hp 1.5L turbo engine, sharp sporty design, and standout value for money.',
                ],
                'features' => [
                    ['ar' => 'محرك تيربو بقوة 172 حصان', 'en' => '172 hp turbo engine'],
                    ['ar' => 'شاشة وسطية عالية الدقة', 'en' => 'HD central touchscreen'],
                    ['ar' => 'مثبت سرعة', 'en' => 'Cruise control'],
                    ['ar' => 'إضاءة LED نهارية وأمامية', 'en' => 'LED headlights & DRLs'],
                    ['ar' => 'فرامل يد كهربائية مع Auto Hold', 'en' => 'Electronic parking brake with Auto Hold'],
                ],
            ],

            // 33. Toyota Raize Standard 2026
            [
                'slug' => 'toyota-raize-standard-2026',
                'slug_ar' => 'تويوتا-رايز-ستاندر-2026',
                'brand' => $toyota,
                'name' => ['ar' => 'تويوتا رايز ستاندر', 'en' => 'Toyota Raize Standard'],
                'model' => 'Raize',
                'model_ar' => 'رايز',
                'year' => 2026,
                'type' => 'crossover',
                'price' => 64000,
                'installment' => 1199,
                'featured' => false,
                'highlight' => 'none',
                'specs' => [
                    'engine' => '1.2L 3 سلندر',
                    'hp' => '87 حصان',
                    'torque' => '113 نيوتن متر',
                    'gearbox' => 'أوتوماتيك CVT',
                    'drive' => 'دفع أمامي FWD',
                    'fuel' => 'بنزين',
                    'seats' => '5',
                    'acceleration' => '13.0 ثانية (0-100)',
                    'max_speed' => '170 كم/س',
                ],
                'colors' => [$white, $silver, $grey, $blue],
                'description' => [
                    'ar' => 'تويوتا رايز ستاندر 2026 كروس أوفر مدمجة اقتصادية جداً ومناسبة للمدينة، تجمع بين الارتفاع العملي وسهولة الركن مع جودة واعتمادية تويوتا.',
                    'en' => 'The 2026 Toyota Raize Standard is an ultra-economical urban crossover offering practical ground clearance, effortless parking, and trusted Toyota reliability.',
                ],
                'features' => [
                    ['ar' => 'شاشة وسطية تدعم Apple CarPlay', 'en' => 'Touchscreen with Apple CarPlay'],
                    ['ar' => 'مصابيح أمامية LED', 'en' => 'LED headlights'],
                    ['ar' => 'كاميرا خلفية وحساسات ركن', 'en' => 'Rear camera & parking sensors'],
                    ['ar' => 'مكيف هواء رقمي', 'en' => 'Digital air conditioning'],
                    ['ar' => 'حجم مدمج مثالي للمدينة', 'en' => 'City-friendly compact size'],
                ],
            ],

            // 34. GAC GS4 Full 2026
            [
                'slug' => 'gac-gs4-full-2026',
                'slug_ar' => 'جاك-gs4-فل-كامل-2026',
                'brand' => $gac,
                'name' => ['ar' => 'GAC GS4 فل كامل', 'en' => 'GAC GS4 Full'],
                'model' => 'GS4',
                'model_ar' => 'GS4',
                'year' => 2026,
                'type' => 'suv',
                'price' => 77250,
                'installment' => 1399,
                'featured' => false,
                'highlight' => 'none',
                'full_safety' => true,
                'specs' => [
                    'engine' => '1.5L 4 سلندر تيربو',
                    'hp' => '177 حصان',
                    'torque' => '270 نيوتن متر',
                    'gearbox' => 'دبل كلتش DCT 7 سرعات',
                    'drive' => 'دفع أمامي FWD',
                    'fuel' => 'بنزين',
                    'seats' => '5',
                    'acceleration' => '9.0 ثانية (0-100)',
                    'max_speed' => '190 كم/س',
                ],
                'colors' => [$white, $black, $grey, $silver],
                'description' => [
                    'ar' => 'جاك GS4 فل كامل 2026 كروس أوفر مجهزة بالكامل بسقف بانورامي ومقاعد جلدية وشاشات حديثة مع محرك 1.5 تيربو بقوة 177 حصان، قيمة مذهلة مقابل السعر.',
                    'en' => 'The 2026 GAC GS4 Full Option comes loaded with a panoramic sunroof, leather seats, modern displays, and a 177 hp 1.5L turbo engine—exceptional value in its class.',
                ],
                'features' => [
                    ['ar' => 'سقف بانورامي', 'en' => 'Panoramic sunroof'],
                    ['ar' => 'مقاعد جلدية بتحكم كهربائي', 'en' => 'Power leather seats'],
                    ['ar' => 'شاشة وسطية كبيرة مع Apple CarPlay', 'en' => 'Large touchscreen with Apple CarPlay'],
                    ['ar' => 'شاحن لاسلكي للهاتف', 'en' => 'Wireless phone charger'],
                    ['ar' => 'كاميرا 360 درجة', 'en' => '360-degree camera'],
                ],
            ],

            // 35. GAC Emkoo Full 2025
            [
                'slug' => 'gac-emkoo-full-2025',
                'slug_ar' => 'جاك-امكو-فل-كامل-2025',
                'brand' => $gac,
                'name' => ['ar' => 'GAC امكو فل كامل', 'en' => 'GAC Emkoo Full'],
                'model' => 'Emkoo',
                'model_ar' => 'امكو',
                'year' => 2025,
                'type' => 'suv',
                'price' => 67000,
                'installment' => 1249,
                'featured' => false,
                'highlight' => 'none',
                'full_safety' => true,
                'specs' => [
                    'engine' => '1.5L 4 سلندر تيربو',
                    'hp' => '177 حصان',
                    'torque' => '270 نيوتن متر',
                    'gearbox' => 'دبل كلتش DCT 7 سرعات',
                    'drive' => 'دفع أمامي FWD',
                    'fuel' => 'بنزين',
                    'seats' => '5',
                    'acceleration' => '8.8 ثانية (0-100)',
                    'max_speed' => '190 كم/س',
                ],
                'colors' => [$white, $black, $grey, $silver],
                'description' => [
                    'ar' => 'جاك امكو فل كامل 2025 تلفت الأنظار بتصميمها الجريء المستقبلي ومقصورتها المجهزة بالكامل. تأتي بمحرك 1.5 تيربو بقوة 177 حصان وتقنيات أمان متقدمة بسعر استثنائي.',
                    'en' => 'The 2025 GAC Emkoo Full Option turns heads with bold futuristic design, a richly equipped cabin, a 177 hp 1.5L turbo engine, and advanced safety tech at an unbeatable price.',
                ],
                'features' => [
                    ['ar' => 'سقف بانورامي', 'en' => 'Panoramic sunroof'],
                    ['ar' => 'مقابض أبواب مخفية وتصميم مستقبلي', 'en' => 'Flush door handles & futuristic styling'],
                    ['ar' => 'مقاعد جلدية بتحكم كهربائي', 'en' => 'Power leather seats'],
                    ['ar' => 'شاشة وسطية مع Apple CarPlay', 'en' => 'Touchscreen with Apple CarPlay'],
                    ['ar' => 'كاميرا 360 درجة', 'en' => '360-degree camera'],
                ],
            ],
        ];
    }
}
