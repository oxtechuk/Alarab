<?php

namespace Database\Seeders;

// use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $this->call(PermissionSeeder::class);
        $this->call(AdminSeeder::class);
        $this->call(CalculatorDefaultsSeeder::class);
        $this->call(ContactSourcesSeeder::class);
        $this->call(AlarabCarsSeeder::class);
        $this->call(AlarabOffersSeeder::class);
        $this->call(HomeSectionSeeder::class);
    }
}
