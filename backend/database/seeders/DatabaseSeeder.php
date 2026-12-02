<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // User::factory(10)->create();

        // Create test user only if it doesn't exist
        $testUser = User::firstOrCreate(
            ['email' => 'test@example.com'],
            [
                'name' => 'Test User',
                'password' => bcrypt('password'),
                'role' => 'admin',
                'status' => 'active',
            ]
        );

        $this->call([
            SuperAdminSeeder::class,
        ]);

        // Pass the test user to seeders
        $this->call(VehicleSeeder::class, false, ['user' => $testUser]);
        $this->call(CustomerSeeder::class, false, ['user' => $testUser]);
        $this->call(BookingSeeder::class, false, ['user' => $testUser]);
    }
}
