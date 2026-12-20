<?php

namespace Database\Seeders;

use App\Models\Brand;
use App\Models\Car;
use App\Models\CarCategory;
use App\Models\Feature;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Storage;

/**
 * Six real cars with real specs and real exterior + interior photos.
 *
 * Photos live in database/seeders/images/showcase/{slug}/ (exterior-*.webp, interior-*.webp)
 * and are copied to the public disk under cars/showcase/{slug}/. Sources and licenses: CREDITS.md in that folder.
 * Prices are indicative and meant to be adjusted from the dashboard. Safe to run again (matched by English slug).
 *
 * php artisan db:seed --class=ShowcaseCarsSeeder
 */
class ShowcaseCarsSeeder extends Seeder
{
    private const SOURCE_DIR = 'seeders/images/showcase';

    private const TARGET_DIR = 'cars/showcase';

    /** @var array<string, array{ar: string, en: string}> */
    private const CATEGORIES = [
        'suv' => ['ar' => 'دفع رباعي', 'en' => 'SUV'],
        'sedan' => ['ar' => 'سيدان', 'en' => 'Sedan'],
        'luxury' => ['ar' => 'فاخرة', 'en' => 'Luxury'],
    ];

    public function run(): void
    {
        foreach ($this->cars() as $index => $data) {
            $brand = Brand::query()->updateOrCreate(
                ['slug' => $data['brand']['slug']],
                ['name' => ['ar' => $data['brand']['ar'], 'en' => $data['brand']['en']], 'is_active' => true],
            );

            $category = CarCategory::query()->updateOrCreate(
                ['slug' => $data['type']],
                ['name' => self::CATEGORIES[$data['type']], 'is_active' => true],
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
                'name' => $data['name'],
                'slug' => ['ar' => $data['slug_ar'], 'en' => $data['slug']],
                'model' => $data['model'],
                'year' => $data['year'],
                'type' => $data['type'],
                'cash_price' => $data['price'],
                'min_down_payment' => (int) round($data['price'] * 0.1),
                'min_installment' => $data['installment'],
                'description' => $data['description'],
                'features' => [
                    'ar' => implode('، ', array_column($data['features'], 'ar')),
                    'en' => implode(', ', array_column($data['features'], 'en')),
                ],
                'specs' => $data['specs'],
                'colors' => $data['colors'],
                'thumbnail' => $images[0]['path'],
                'is_featured' => true,
                'is_active' => true,
                'is_highlighted' => $index < 3 ? 'featured' : 'new_arrival',
                'availability_status' => 'available',
            ]);
            $car->save();

            $car->features_list()->sync(array_map(
                fn (array $feature): int => Feature::query()->updateOrCreate(
                    ['name->en' => $feature['en']],
                    ['name' => $feature, 'icon' => 'bi bi-patch-check'],
                )->id,
                $data['features'],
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

            $this->command?->info("{$data['name']['en']}: ".count($images).' photos');
        }
    }

    /**
     * Copies the car's photos to the public disk, exterior first.
     *
     * @return list<array{path: string, type: string}>
     */
    private function publishImages(string $slug): array
    {
        $files = glob(database_path(self::SOURCE_DIR."/{$slug}/*.webp")) ?: [];
        usort($files, fn (string $a, string $b): int => [str_contains(basename($a), 'interior'), basename($a)] <=> [str_contains(basename($b), 'interior'), basename($b)]);

        return array_map(function (string $file) use ($slug): array {
            $path = self::TARGET_DIR."/{$slug}/".basename($file);
            Storage::disk('public')->put($path, file_get_contents($file));

            return ['path' => $path, 'type' => str_contains(basename($file), 'interior') ? 'interior' : 'exterior'];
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

        return [
            [
                'slug' => 'toyota-land-cruiser-300-2025',
                'slug_ar' => 'تويوتا-لاند-كروزر-300-2025',
                'brand' => ['slug' => 'toyota', 'ar' => 'تويوتا', 'en' => 'Toyota'],
                'name' => ['ar' => 'تويوتا لاند كروزر 300', 'en' => 'Toyota Land Cruiser 300'],
                'model' => 'Land Cruiser 300',
                'year' => 2025,
                'type' => 'suv',
                'price' => 295000,
                'installment' => 4990,
                'specs' => [
                    'engine' => '3.5L V6 تيربو مزدوج',
                    'hp' => '409 حصان',
                    'torque' => '650 نيوتن متر',
                    'gearbox' => 'أوتوماتيك 10 سرعات',
                    'drive' => 'دفع رباعي 4WD',
                    'fuel' => 'بنزين',
                    'seats' => '7',
                    'acceleration' => '6.7 ثانية (0-100)',
                    'max_speed' => '210 كم/س',
                ],
                'colors' => [$white, $black, $silver],
                'description' => [
                    'ar' => 'أيقونة الطرق الوعرة في الجيل الجديد على منصة TNGA-F، بمحرك V6 تيربو مزدوج بقوة 409 حصان وناقل حركة من 10 سرعات، مع نظام تعليق متطور وسبعة مقاعد لراحة العائلة.',
                    'en' => 'The off-road icon rebuilt on the TNGA-F platform, with a 409 hp twin-turbo V6, a 10-speed automatic, advanced suspension and seven seats for the whole family.',
                ],
                'features' => [
                    ['ar' => 'نظام دفع رباعي بدوام كامل', 'en' => 'Full-time 4WD'],
                    ['ar' => 'نظام اختيار التضاريس', 'en' => 'Multi-Terrain Select'],
                    ['ar' => 'شاشة لمس 12.3 بوصة', 'en' => '12.3-inch touchscreen'],
                    ['ar' => 'حزمة تويوتا للسلامة', 'en' => 'Toyota Safety Sense'],
                    ['ar' => 'كاميرا 360 درجة', 'en' => '360-degree camera'],
                ],
            ],
            [
                'slug' => 'lexus-lx-600-2025',
                'slug_ar' => 'لكزس-ال-اكس-600-2025',
                'brand' => ['slug' => 'lexus', 'ar' => 'لكزس', 'en' => 'Lexus'],
                'name' => ['ar' => 'لكزس LX 600', 'en' => 'Lexus LX 600'],
                'model' => 'LX 600',
                'year' => 2025,
                'type' => 'luxury',
                'price' => 545000,
                'installment' => 9150,
                'specs' => [
                    'engine' => '3.5L V6 تيربو مزدوج',
                    'hp' => '409 حصان',
                    'torque' => '650 نيوتن متر',
                    'gearbox' => 'أوتوماتيك 10 سرعات',
                    'drive' => 'دفع رباعي 4WD',
                    'fuel' => 'بنزين',
                    'seats' => '7',
                    'acceleration' => '6.9 ثانية (0-100)',
                    'max_speed' => '210 كم/س',
                ],
                'colors' => [$white, $black, $silver],
                'description' => [
                    'ar' => 'فخامة لكزس المطلقة مع قدرات الطرق الوعرة: مقصورة مصنوعة يدويًا، محرك V6 تيربو مزدوج بقوة 409 حصان، ونظام تعليق هيدروليكي متكيف.',
                    'en' => 'Lexus flagship luxury with real off-road ability: a hand-crafted cabin, a 409 hp twin-turbo V6 and adaptive hydraulic suspension.',
                ],
                'features' => [
                    ['ar' => 'نظام صوت مارك ليفنسون', 'en' => 'Mark Levinson audio'],
                    ['ar' => 'تعليق متكيف AVS', 'en' => 'Adaptive Variable Suspension'],
                    ['ar' => 'مقاعد جلدية مدفأة ومبردة', 'en' => 'Heated and ventilated leather seats'],
                    ['ar' => 'شاشتان 12.3 و7 بوصات', 'en' => 'Dual 12.3 and 7-inch screens'],
                    ['ar' => 'حزمة لكزس للسلامة 2.5+', 'en' => 'Lexus Safety System+ 2.5'],
                ],
            ],
            [
                'slug' => 'mercedes-benz-s500-2025',
                'slug_ar' => 'مرسيدس-بنز-اس-500-2025',
                'brand' => ['slug' => 'mercedes-benz', 'ar' => 'مرسيدس بنز', 'en' => 'Mercedes-Benz'],
                'name' => ['ar' => 'مرسيدس بنز S 500', 'en' => 'Mercedes-Benz S 500'],
                'model' => 'S 500 4MATIC',
                'year' => 2025,
                'type' => 'luxury',
                'price' => 720000,
                'installment' => 12100,
                'specs' => [
                    'engine' => '3.0L 6 سلندر تيربو + EQ Boost',
                    'hp' => '429 حصان',
                    'torque' => '520 نيوتن متر',
                    'gearbox' => 'أوتوماتيك 9G-TRONIC',
                    'drive' => 'دفع كلي 4MATIC',
                    'fuel' => 'بنزين (هجين خفيف)',
                    'seats' => '5',
                    'acceleration' => '4.9 ثانية (0-100)',
                    'max_speed' => '250 كم/س',
                ],
                'colors' => [$black, $silver, $white],
                'description' => [
                    'ar' => 'السيدان الفاخرة المرجعية من مرسيدس: محرك 6 سلندر مع تقنية الهجين الخفيف بقوة 429 حصان، نظام MBUX بشاشة OLED، ومقصورة خلفية بمستوى درجة الأعمال.',
                    'en' => 'The benchmark luxury sedan: a 429 hp mild-hybrid inline-six, MBUX with an OLED display and a business-class rear cabin.',
                ],
                'features' => [
                    ['ar' => 'نظام MBUX بشاشة OLED 12.8 بوصة', 'en' => 'MBUX with 12.8-inch OLED'],
                    ['ar' => 'تعليق هوائي AIRMATIC', 'en' => 'AIRMATIC air suspension'],
                    ['ar' => 'نظام صوت Burmester ثلاثي الأبعاد', 'en' => 'Burmester 3D sound'],
                    ['ar' => 'إضاءة داخلية محيطة', 'en' => 'Ambient lighting'],
                    ['ar' => 'مقاعد بتدليك', 'en' => 'Massage seats'],
                ],
            ],
            [
                'slug' => 'toyota-camry-2025',
                'slug_ar' => 'تويوتا-كامري-2025',
                'brand' => ['slug' => 'toyota', 'ar' => 'تويوتا', 'en' => 'Toyota'],
                'name' => ['ar' => 'تويوتا كامري هايبرد', 'en' => 'Toyota Camry Hybrid'],
                'model' => 'Camry',
                'year' => 2025,
                'type' => 'sedan',
                'price' => 128000,
                'installment' => 2150,
                'specs' => [
                    'engine' => '2.5L 4 سلندر هايبرد',
                    'hp' => '225 حصان',
                    'gearbox' => 'أوتوماتيك e-CVT',
                    'drive' => 'دفع أمامي',
                    'fuel' => 'هجين',
                    'seats' => '5',
                    'acceleration' => '7.6 ثانية (0-100)',
                    'max_speed' => '180 كم/س',
                ],
                'colors' => [$white, $black, $grey],
                'description' => [
                    'ar' => 'الجيل التاسع من كامري بتصميم جديد كليًا ونظام هايبرد من الجيل الخامس بقوة 225 حصان واستهلاك وقود اقتصادي، مع تقنيات أمان وراحة متقدمة.',
                    'en' => 'The all-new ninth-generation Camry with a fifth-generation 225 hp hybrid system, low fuel use and advanced safety and comfort tech.',
                ],
                'features' => [
                    ['ar' => 'شاشة متعددة الوسائط 12.3 بوصة', 'en' => '12.3-inch multimedia screen'],
                    ['ar' => 'أبل كاربلاي وأندرويد أوتو لاسلكي', 'en' => 'Wireless Apple CarPlay and Android Auto'],
                    ['ar' => 'حزمة تويوتا للسلامة 3.0', 'en' => 'Toyota Safety Sense 3.0'],
                    ['ar' => 'شاحن لاسلكي', 'en' => 'Wireless charger'],
                ],
            ],
            [
                'slug' => 'hyundai-tucson-2025',
                'slug_ar' => 'هيونداي-توسان-2025',
                'brand' => ['slug' => 'hyundai', 'ar' => 'هيونداي', 'en' => 'Hyundai'],
                'name' => ['ar' => 'هيونداي توسان', 'en' => 'Hyundai Tucson'],
                'model' => 'Tucson',
                'year' => 2025,
                'type' => 'suv',
                'price' => 112000,
                'installment' => 1890,
                'specs' => [
                    'engine' => '1.6L 4 سلندر تيربو',
                    'hp' => '180 حصان',
                    'torque' => '265 نيوتن متر',
                    'gearbox' => 'أوتوماتيك 8 سرعات',
                    'drive' => 'دفع أمامي',
                    'fuel' => 'بنزين',
                    'seats' => '5',
                    'max_speed' => '201 كم/س',
                ],
                'colors' => [$grey, $white, ['name' => 'أحمر / Red', 'hex' => '#A3161C']],
                'description' => [
                    'ar' => 'SUV عائلية بتصميم جريء وإضاءة نهارية مخفية في الشبك، بمحرك 1.6 تيربو بقوة 180 حصان ومقصورة واسعة بشاشات رقمية بانورامية.',
                    'en' => 'A family SUV with a bold design and hidden-in-grille daytime lights, a 180 hp 1.6 turbo and a roomy cabin with panoramic digital screens.',
                ],
                'features' => [
                    ['ar' => 'شاشتان مدمجتان 12.3 بوصة', 'en' => 'Twin 12.3-inch screens'],
                    ['ar' => 'مثبت سرعة ذكي', 'en' => 'Smart cruise control'],
                    ['ar' => 'نظام مساعدة البقاء في المسار', 'en' => 'Lane keeping assist'],
                    ['ar' => 'فتحة سقف بانورامية', 'en' => 'Panoramic sunroof'],
                ],
            ],
            [
                'slug' => 'jetour-dashing-2025',
                'slug_ar' => 'جيتور-داشينج-2025',
                'brand' => ['slug' => 'jetour', 'ar' => 'جيتور', 'en' => 'Jetour'],
                'name' => ['ar' => 'جيتور داشينج', 'en' => 'Jetour Dashing'],
                'model' => 'Dashing',
                'year' => 2025,
                'type' => 'suv',
                'price' => 99900,
                'installment' => 1690,
                'specs' => [
                    'engine' => '1.6L 4 سلندر تيربو',
                    'hp' => '197 حصان',
                    'torque' => '290 نيوتن متر',
                    'gearbox' => 'أوتوماتيك 7 سرعات DCT',
                    'drive' => 'دفع أمامي',
                    'fuel' => 'بنزين',
                    'seats' => '5',
                    'max_speed' => '200 كم/س',
                ],
                'colors' => [$grey, $white, $black],
                'description' => [
                    'ar' => 'SUV كوبيه بتصميم مستقبلي وشبك أمامي مميز، بمحرك 1.6 تيربو بقوة 197 حصان وقمرة قيادة رقمية بالكامل بشاشات كبيرة.',
                    'en' => 'A coupe-styled SUV with a futuristic design and signature grille, a 197 hp 1.6 turbo and a fully digital cockpit with large screens.',
                ],
                'features' => [
                    ['ar' => 'شاشة وسائط 15.6 بوصة', 'en' => '15.6-inch media screen'],
                    ['ar' => 'عدادات رقمية 10.25 بوصة', 'en' => '10.25-inch digital cluster'],
                    ['ar' => 'كاميرا 540 درجة', 'en' => '540-degree camera'],
                    ['ar' => 'مقاعد جلدية كهربائية', 'en' => 'Power leather seats'],
                ],
            ],
        ];
    }
}
