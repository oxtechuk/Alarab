<?php

namespace Database\Seeders;

use App\Models\Car;
use App\Models\Offer;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Storage;

/**
 * Replaces legacy demo offers (with broken localhost image URLs) with 3 real
 * Al Araba Al Mawthouqa offers using the official 16:9 WebP banners and linked
 * to real cars from AlarabCarsSeeder.
 *
 * Safe to run repeatedly (idempotent):
 *   php artisan db:seed --class=AlarabOffersSeeder --force
 */
class AlarabOffersSeeder extends Seeder
{
    private const BANNER_SOURCE = 'resources/storefront/public/images/banners';

    private const TARGET_DIR = 'offers/alarab';

    public function run(): void
    {
        // Deactivate any old demo offers pointing to localhost or missing images
        Offer::query()
            ->where(function ($q) {
                $q->where('image', 'like', '%localhost%')
                    ->orWhere('image', 'like', '%all-cars-offer-page%')
                    ->orWhere('image', 'like', '%offerCard%')
                    ->orWhere('image', 'like', '%offer.png%');
            })
            ->update(['is_active' => false]);

        $now = now();

        $definitions = [
            [
                'banner' => 'banner-najdi-16x9.webp',
                'tag' => 'finance',
                'title' => [
                    'ar' => '0% دفعة أولى و0% رسوم إدارية على أحدث الموديلات',
                    'en' => '0% Down Payment & 0% Admin Fees on Latest Models',
                ],
                'description' => [
                    'ar' => 'سيارتك اللي تتمناها تلقاها عندنا! تشكيلة متنوعة من سيارات 2026 و2027 تناسب احتياجك وميزانيتك بدون دفعة أولى وبدون رسوم إدارية.',
                    'en' => 'Find the car you dream of with us. A wide lineup of 2026 & 2027 models with 0% down payment and 0% admin fees.',
                ],
                'discount_percent' => null,
                'ends_at' => $now->copy()->addDays(45),
                'slugs' => [
                    'hyundai-sonata-fleet-2026',
                    'kia-sportage-standard-2026',
                    'gac-gs4-full-2026',
                    'toyota-camry-e-2026',
                ],
            ],
            [
                'banner' => 'banner-red-sky-16x9.webp',
                'tag' => 'model',
                'title' => [
                    'ar' => 'امتلك سيارتك بتمويل يصل إلى 60 شهراً',
                    'en' => 'Own Your Car with Financing up to 60 Months',
                ],
                'description' => [
                    'ar' => 'ريّح بالك من البداية مع خيارات تمويل مرنة تصل إلى 60 شهراً للرواتب التي تبدأ من 3,500 ريال سعودي عبر جميع البنوك وشركات التمويل المعتمدة.',
                    'en' => 'Flexible financing terms up to 60 months for salaries starting from 3,500 SAR across approved banks and finance companies.',
                ],
                'discount_percent' => null,
                'ends_at' => $now->copy()->addDays(60),
                'slugs' => [
                    'hyundai-elantra-smart-2026',
                    'hyundai-tucson-standard-2026',
                    'toyota-corolla-standard-2026',
                    'ford-territory-ambiente-2026',
                ],
            ],
            [
                'banner' => 'banner-rock-16x9.webp',
                'tag' => 'finance',
                'title' => [
                    'ar' => 'خيارات أكثر.. وسيارتك أقرب بدون دفعة أولى',
                    'en' => 'More Choices, Closer to Your Next SUV',
                ],
                'description' => [
                    'ar' => 'عروض حصرية على سيارات الدفع الرباعي والكروس أوفر 2026 بدون دفعة أولى وبدون رسوم إدارية وموافقات فورية.',
                    'en' => 'Exclusive offers on 2026 SUVs and crossovers with 0% down payment, 0% admin fees, and fast approvals.',
                ],
                'discount_percent' => null,
                'ends_at' => $now->copy()->addDays(30),
                'slugs' => [
                    'baw-212-adventure-2026',
                    'jetour-t2-luxury-2026',
                    'hyundai-creta-standard-plus-2026',
                    'gmc-sierra-standard-2026',
                ],
            ],
        ];

        foreach ($definitions as $def) {
            $sourceFile = base_path(self::BANNER_SOURCE.'/'.$def['banner']);
            if (! is_file($sourceFile)) {
                $this->command?->warn("Banner not found: {$sourceFile}, skipped.");

                continue;
            }

            $targetPath = self::TARGET_DIR.'/'.$def['banner'];
            Storage::disk('public')->put($targetPath, file_get_contents($sourceFile));

            $carIds = Car::query()
                ->whereIn('slug->en', $def['slugs'])
                ->pluck('id')
                ->all();

            $offer = Offer::query()->updateOrCreate(
                ['title->ar' => $def['title']['ar']],
                [
                    'car_id' => $carIds[0] ?? null,
                    'image' => $targetPath,
                    'title' => $def['title'],
                    'description' => $def['description'],
                    'discount_percent' => $def['discount_percent'],
                    'tag' => $def['tag'],
                    'starts_at' => $now,
                    'ends_at' => $def['ends_at'],
                    'is_active' => true,
                ],
            );

            if ($carIds !== []) {
                $offer->cars()->sync($carIds);
            }

            $this->command?->info("Offer ready: {$def['title']['en']} (".count($carIds).' cars)');
        }
    }
}
