<?php

namespace Database\Seeders;
use Illuminate\Database\Seeder;
use App\Models\Vehicle;

class VehicleSeeder extends Seeder
{
    public function run($user = null): void
    {
        $userId = $user ? $user->id : null;

        Vehicle::updateOrCreate(
            ['plate_number' => 'ABC 1234'],
            [
                'name' => 'Toyota Vios 2020',
                'status' => 'available',
                'notes' => 'White, good condition',
                'odometer' => 45000,
                'user_id' => $userId,
            ]
        );

        Vehicle::updateOrCreate(
            ['plate_number' => 'XYZ 5678'],
            [
                'name' => 'Honda City 2021',
                'status' => 'available',
                'notes' => null,
                'odometer' => 30000,
                'user_id' => $userId,
            ]
        );

        Vehicle::updateOrCreate(
            ['plate_number' => 'DEF 9012'],
            [
                'name' => 'Mitsubishi Mirage 2019',
                'status' => 'maintenance',
                'notes' => 'Under repair - brake system',
                'odometer' => 60000,
                'user_id' => $userId,
            ]
        );

        Vehicle::updateOrCreate(
            ['plate_number' => 'GHI 3456'],
            [
                'name' => 'Toyota Innova 2022',
                'status' => 'available',
                'notes' => 'Silver, 7-seater, family van',
                'odometer' => 15000,
                'user_id' => $userId,
            ]
        );

        Vehicle::updateOrCreate(
            ['plate_number' => 'JKL 7890'],
            [
                'name' => 'Suzuki Ertiga 2021',
                'status' => 'available',
                'notes' => 'Black, MPV, economical',
                'odometer' => 25000,
                'user_id' => $userId,
            ]
        );
    }
}
