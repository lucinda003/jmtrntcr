<?php

namespace Database\Seeders;
use Illuminate\Database\Seeder;
use App\Models\Vehicle;

class VehicleSeeder extends Seeder
{
    public function run(): void
    {
        Vehicle::updateOrCreate(
            ['plate_number' => 'ABC 1234'],
            [
                'name' => 'Toyota Vios 2020',
                'status' => 'available',
                'notes' => 'White, good condition',
                'odometer' => 45000,
            ]
        );

        Vehicle::updateOrCreate(
            ['plate_number' => 'XYZ 5678'],
            [
                'name' => 'Honda City 2021',
                'status' => 'available',
                'notes' => null,
                'odometer' => 30000,
            ]
        );

        Vehicle::updateOrCreate(
            ['plate_number' => 'DEF 9012'],
            [
                'name' => 'Mitsubishi Mirage 2019',
                'status' => 'maintenance',
                'notes' => 'Under repair - brake system',
                'odometer' => 60000,
            ]
        );
    }
}
