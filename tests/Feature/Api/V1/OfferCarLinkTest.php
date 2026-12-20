<?php

declare(strict_types=1);

namespace Tests\Feature\Api\V1;

use App\Models\Car;
use App\Models\Employee;
use App\Models\Offer;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * The dashboard links an offer to a car with `car_id`; the storefront reads the `car_offer` pivot.
 */
final class OfferCarLinkTest extends TestCase
{
    use RefreshDatabase;

    private Employee $admin;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = Employee::factory()->admin()->create();
    }

    public function test_car_picked_in_dashboard_shows_on_the_store_offer(): void
    {
        $car = Car::factory()->create(['is_active' => true]);

        $this->actingAs($this->admin, 'employee')
            ->postJson(route('api.v1.catalog.offers.store'), [
                'title' => ['ar' => 'عرض التمويل', 'en' => 'Finance offer'],
                'description' => ['ar' => 'وصف', 'en' => 'Description'],
                'car_id' => $car->id,
                'tag' => 'finance',
                'special_installment' => 1999,
                'is_active' => true,
            ])
            ->assertCreated();

        $offer = Offer::query()->latest('id')->firstOrFail();
        $this->assertSame('finance', $offer->tag);
        $this->assertDatabaseHas('car_offer', ['offer_id' => $offer->id, 'car_id' => $car->id]);

        $this->getJson(route('v1.store.api.offers.index'))
            ->assertOk()
            ->assertJsonPath('data.0.id', $offer->id)
            ->assertJsonPath('data.0.cars.0.id', $car->id)
            ->assertJsonPath('data.0.cars.0.slug', $car->slug);
    }

    public function test_changing_the_car_moves_the_link(): void
    {
        $firstCar = Car::factory()->create();
        $secondCar = Car::factory()->create();
        $offer = Offer::query()->create(['title' => ['ar' => 'عرض', 'en' => 'Offer'], 'car_id' => $firstCar->id, 'is_active' => true]);

        $this->actingAs($this->admin, 'employee')
            ->putJson(route('api.v1.catalog.offers.update', $offer), ['car_id' => $secondCar->id])
            ->assertOk();

        $this->assertDatabaseMissing('car_offer', ['offer_id' => $offer->id, 'car_id' => $firstCar->id]);
        $this->assertDatabaseHas('car_offer', ['offer_id' => $offer->id, 'car_id' => $secondCar->id]);
    }

    public function test_clearing_the_car_unlinks_it(): void
    {
        $car = Car::factory()->create();
        $offer = Offer::query()->create(['title' => ['ar' => 'عرض', 'en' => 'Offer'], 'car_id' => $car->id, 'is_active' => true]);

        $this->actingAs($this->admin, 'employee')
            ->putJson(route('api.v1.catalog.offers.update', $offer), ['car_id' => null])
            ->assertOk();

        $this->assertDatabaseMissing('car_offer', ['offer_id' => $offer->id]);
    }

    public function test_cars_linked_only_through_the_pivot_are_kept_on_unrelated_edits(): void
    {
        $car = Car::factory()->create();
        $offer = Offer::query()->create(['title' => ['ar' => 'عرض', 'en' => 'Offer'], 'is_active' => true]);
        $offer->cars()->attach($car->id);

        $this->actingAs($this->admin, 'employee')
            ->putJson(route('api.v1.catalog.offers.update', $offer), ['discount_percent' => 10])
            ->assertOk();

        $this->assertDatabaseHas('car_offer', ['offer_id' => $offer->id, 'car_id' => $car->id]);
    }

    public function test_an_invalid_offer_type_is_rejected(): void
    {
        $this->actingAs($this->admin, 'employee')
            ->postJson(route('api.v1.catalog.offers.store'), [
                'title' => ['ar' => 'عرض', 'en' => 'Offer'],
                'tag' => 'bogus',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('tag');
    }
}
