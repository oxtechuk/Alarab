<?php

namespace App\Observers;

use App\Models\Offer;
use App\Services\Cache\HomeCacheService;
use App\Services\Cache\OfferCacheService;

class OfferObserver
{
    public function __construct(
        private HomeCacheService $homeCache,
        private OfferCacheService $offerCache,
    ) {}

    public function saved(Offer $offer): void
    {
        $this->syncLinkedCar($offer);
        $this->homeCache->forgetHome();
        $this->offerCache->forgetOffers();
    }

    public function deleted(Offer $offer): void
    {
        $this->homeCache->forgetHome();
        $this->offerCache->forgetOffers();
    }

    public function forceDeleted(Offer $offer): void
    {
        $this->homeCache->forgetHome();
        $this->offerCache->forgetOffers();
    }

    /**
     * The dashboard links an offer to one car through `car_id`, while the store reads the `car_offer` pivot:
     * keep the pivot in step so the car the admin picked shows on the storefront.
     */
    private function syncLinkedCar(Offer $offer): void
    {
        if (! $offer->wasRecentlyCreated && ! $offer->wasChanged('car_id')) {
            return;
        }

        $previousCarId = $offer->getOriginal('car_id');
        if ($previousCarId && (int) $previousCarId !== (int) $offer->car_id) {
            $offer->cars()->detach($previousCarId);
        }

        if ($offer->car_id) {
            $offer->cars()->syncWithoutDetaching([$offer->car_id]);
        }
    }
}
