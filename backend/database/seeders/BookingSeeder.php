<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Booking;
use Carbon\Carbon;

class BookingSeeder extends Seeder
{
    public function run($user = null): void
    {
        $userId = $user ? $user->id : null;

        // === NOVEMBER 2026 (Last Month) - Completed Bookings ===
        
        // Nov 5-7: Completed
        Booking::updateOrCreate(
            ['id' => 1],
            [
                'customer_id' => 1,
                'vehicle_id' => 1,
                'destination' => 'Baguio City',
                'scheduled_pickup' => Carbon::parse('2026-11-05'),
                'scheduled_return' => Carbon::parse('2026-11-07'),
                'rental_fee' => 5000,
                'reservation_fee' => 500,
                'carwash_fee' => 200,
                'discount' => 0,
                'additional_charges' => 0,
                'status' => 'completed',
                'notes' => 'November trip - completed',
                'user_id' => $userId,
            ]
        );

        // Nov 10-12: Completed
        Booking::updateOrCreate(
            ['id' => 2],
            [
                'customer_id' => 2,
                'vehicle_id' => 2,
                'destination' => 'Tagaytay',
                'scheduled_pickup' => Carbon::parse('2026-11-10'),
                'scheduled_return' => Carbon::parse('2026-11-12'),
                'rental_fee' => 3000,
                'reservation_fee' => 500,
                'carwash_fee' => 150,
                'discount' => 0,
                'additional_charges' => 0,
                'status' => 'completed',
                'notes' => 'November trip - completed',
                'user_id' => $userId,
            ]
        );

        // Nov 20-22: Completed
        Booking::updateOrCreate(
            ['id' => 3],
            [
                'customer_id' => 3,
                'vehicle_id' => 3,
                'destination' => 'Batangas',
                'scheduled_pickup' => Carbon::parse('2026-11-20'),
                'scheduled_return' => Carbon::parse('2026-11-22'),
                'rental_fee' => 4000,
                'reservation_fee' => 500,
                'carwash_fee' => 200,
                'discount' => 0,
                'additional_charges' => 0,
                'status' => 'completed',
                'notes' => 'November trip - completed',
                'user_id' => $userId,
            ]
        );
        
        // Total November Revenue: ₱5,700 + ₱3,650 + ₱4,700 = ₱14,050

        // === DECEMBER 2026 (This Month) - Completed Bookings ===
        
        // Today (Dec 1): Just completed
        Booking::updateOrCreate(
            ['id' => 4],
            [
                'customer_id' => 1,
                'vehicle_id' => 1,
                'destination' => 'Manila Bay',
                'scheduled_pickup' => Carbon::parse('2026-11-30'),
                'scheduled_return' => Carbon::parse('2026-12-01'),
                'rental_fee' => 2000,
                'reservation_fee' => 500,
                'carwash_fee' => 100,
                'discount' => 0,
                'additional_charges' => 0,
                'status' => 'completed',
                'notes' => 'Today completed - for today income',
                'user_id' => $userId,
            ]
        );

        // Dec 1-2: Ongoing (will complete tomorrow)
        Booking::updateOrCreate(
            ['id' => 5],
            [
                'customer_id' => 2,
                'vehicle_id' => 2,
                'destination' => 'Antipolo',
                'scheduled_pickup' => Carbon::parse('2026-12-01'),
                'scheduled_return' => Carbon::parse('2026-12-02'),
                'rental_fee' => 1500,
                'reservation_fee' => 500,
                'carwash_fee' => 0,
                'discount' => 0,
                'additional_charges' => 0,
                'status' => 'ongoing',
                'notes' => 'Ongoing trip',
                'user_id' => $userId,
            ]
        );

        // Dec 5-7: Scheduled
        Booking::updateOrCreate(
            ['id' => 6],
            [
                'customer_id' => 3,
                'vehicle_id' => 3,
                'destination' => 'Subic',
                'scheduled_pickup' => Carbon::parse('2026-12-05'),
                'scheduled_return' => Carbon::parse('2026-12-07'),
                'rental_fee' => 6000,
                'reservation_fee' => 500,
                'carwash_fee' => 300,
                'discount' => 0,
                'additional_charges' => 0,
                'status' => 'scheduled',
                'notes' => 'Future booking',
                'user_id' => $userId,
            ]
        );

        // Dec 10-15: Scheduled
        Booking::updateOrCreate(
            ['id' => 7],
            [
                'customer_id' => 4,
                'vehicle_id' => 4,
                'destination' => 'Palawan',
                'scheduled_pickup' => Carbon::parse('2026-12-10'),
                'scheduled_return' => Carbon::parse('2026-12-15'),
                'rental_fee' => 15000,
                'reservation_fee' => 1500,
                'carwash_fee' => 500,
                'discount' => 1000,
                'additional_charges' => 0,
                'status' => 'scheduled',
                'notes' => 'Christmas vacation - family trip',
                'user_id' => $userId,
            ]
        );

        // Dec 20-25: Scheduled (Christmas)
        Booking::updateOrCreate(
            ['id' => 8],
            [
                'customer_id' => 5,
                'vehicle_id' => 5,
                'destination' => 'Baguio',
                'scheduled_pickup' => Carbon::parse('2026-12-20'),
                'scheduled_return' => Carbon::parse('2026-12-25'),
                'rental_fee' => 10000,
                'reservation_fee' => 1000,
                'carwash_fee' => 500,
                'discount' => 500,
                'additional_charges' => 0,
                'status' => 'scheduled',
                'notes' => 'Christmas vacation',
                'user_id' => $userId,
            ]
        );
        
        // Total December Revenue (so far): ₱2,600 (only 1 completed)
        // Expected trend: -81.5% vs last month (₱2,600 vs ₱14,050)
    }
}
