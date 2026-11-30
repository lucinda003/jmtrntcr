<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Booking;
use Carbon\Carbon;

class BookingSeeder extends Seeder
{
    public function run(): void
    {
        // Past completed booking
        Booking::updateOrCreate(
            ['id' => 1],
            [
                'customer_id' => 1,
                'vehicle_id' => 1,
                'destination' => 'Baguio City',
                'scheduled_pickup' => Carbon::now()->subDays(5),
                'scheduled_return' => Carbon::now()->subDays(3),
                'rental_fee' => 3000,
                'discount' => 0,
                'additional_charges' => 0,
                'status' => 'completed',
                'notes' => 'Trip completed successfully',
            ]
        );

        // Ongoing booking
        Booking::updateOrCreate(
            ['id' => 2],
            [
                'customer_id' => 2,
                'vehicle_id' => 2,
                'destination' => 'Tagaytay',
                'scheduled_pickup' => Carbon::now()->subDays(1),
                'scheduled_return' => Carbon::now()->addDays(1),
                'rental_fee' => 2500,
                'discount' => 100,
                'additional_charges' => 0,
                'status' => 'ongoing',
                'notes' => 'Customer picked up vehicle yesterday',
            ]
        );

        // Upcoming scheduled booking
        Booking::updateOrCreate(
            ['id' => 3],
            [
                'customer_id' => 3,
                'vehicle_id' => 1,
                'destination' => 'Subic',
                'scheduled_pickup' => Carbon::now()->addDays(5),
                'scheduled_return' => Carbon::now()->addDays(7),
                'rental_fee' => 4000,
                'discount' => 200,
                'additional_charges' => 0,
                'status' => 'scheduled',
            ]
        );

        // Cancelled booking
        Booking::updateOrCreate(
            ['id' => 4],
            [
                'customer_id' => 4,
                'vehicle_id' => 3,
                'destination' => 'Cebu',
                'scheduled_pickup' => Carbon::now()->addDays(10),
                'scheduled_return' => Carbon::now()->addDays(15),
                'rental_fee' => 10000,
                'discount' => 500,
                'additional_charges' => 0,
                'status' => 'cancelled',
                'notes' => 'Customer cancelled due to flight cancellation',
            ]
        );
    }
}
