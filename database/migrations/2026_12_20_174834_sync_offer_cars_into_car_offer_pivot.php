<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Offers linked to a car from the dashboard only had `offers.car_id`; the store reads the `car_offer` pivot.
 * Copies the missing links into the pivot (additive, nothing is removed).
 */
return new class extends Migration
{
    public function up(): void
    {
        $missing = DB::table('offers')
            ->whereNotNull('offers.car_id')
            ->whereExists(fn ($q) => $q->selectRaw('1')->from('cars')->whereColumn('cars.id', 'offers.car_id'))
            ->whereNotExists(fn ($q) => $q->selectRaw('1')->from('car_offer')
                ->whereColumn('car_offer.offer_id', 'offers.id')
                ->whereColumn('car_offer.car_id', 'offers.car_id'))
            ->get(['offers.id', 'offers.car_id']);

        $now = now();
        foreach ($missing as $offer) {
            DB::table('car_offer')->insert([
                'car_id' => $offer->car_id,
                'offer_id' => $offer->id,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        }
    }

    public function down(): void
    {
        // Additive data fix: nothing to undo.
    }
};
