<?php

namespace Tests\Feature;

use App\Models\Car;
use Database\Seeders\ShowcaseCarsSeeder;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class ShowcaseCarsSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_it_seeds_six_cars_with_exterior_and_interior_photos(): void
    {
        Storage::fake('public');

        $this->seed(ShowcaseCarsSeeder::class);

        $cars = $this->showcaseCars()->with(['images', 'brand', 'features_list'])->get();
        $this->assertCount(6, $cars);

        foreach ($cars as $car) {
            $this->assertNotNull($car->brand);
            $this->assertNotEmpty($car->specs['hp'] ?? null);
            $this->assertNotNull($car->horsepower);
            $this->assertTrue($car->images->contains('type', 'exterior'));
            $this->assertTrue($car->images->contains('type', 'interior'));
            $this->assertSame('exterior', $car->images->first()->type);
            $this->assertNotEmpty($car->features_list);
            Storage::disk('public')->assertExists($car->getRawOriginal('thumbnail'));
        }
    }

    public function test_running_it_twice_does_not_duplicate_cars_or_photos(): void
    {
        Storage::fake('public');

        $this->seed(ShowcaseCarsSeeder::class);
        $imageCount = $this->showcaseCars()->withCount('images')->get()->sum('images_count');

        $this->seed(ShowcaseCarsSeeder::class);

        $this->assertSame(6, $this->showcaseCars()->count());
        $this->assertSame($imageCount, $this->showcaseCars()->withCount('images')->get()->sum('images_count'));
    }

    /**
     * @return Builder<Car>
     */
    private function showcaseCars(): Builder
    {
        return Car::query()->where('thumbnail', 'like', 'cars/showcase/%');
    }
}
