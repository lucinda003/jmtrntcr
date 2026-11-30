<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\Customer;
use App\Models\User;
use App\Models\Vehicle;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class BookingTest extends TestCase
{
    use RefreshDatabase;

    private User $user;
    private Vehicle $vehicle;
    private Customer $customer;

    protected function setUp(): void
    {
        parent::setUp();

        $this->user = User::factory()->admin()->create();
        $this->vehicle = Vehicle::factory()->create([
            'user_id' => $this->user->id,
            'status' => 'available',
        ]);
        $this->customer = Customer::factory()->create([
            'user_id' => $this->user->id,
        ]);
    }

    public function test_cannot_book_vehicle_with_overlapping_dates(): void
    {
        // Create existing booking from day 0 to day 3
        Booking::factory()->create([
            'user_id' => $this->user->id,
            'vehicle_id' => $this->vehicle->id,
            'customer_id' => $this->customer->id,
            'scheduled_pickup' => now(),
            'scheduled_return' => now()->addDays(3),
            'status' => 'scheduled',
        ]);

        // Attempt overlapping booking from day 1 to day 2 (overlaps)
        $response = $this->actingAs($this->user)
            ->postJson('/api/bookings', [
                'vehicle_id' => $this->vehicle->id,
                'customer_id' => $this->customer->id,
                'destination' => 'Test Destination',
                'scheduled_pickup' => now()->addDay()->format('Y-m-d H:i:s'),
                'scheduled_return' => now()->addDays(2)->format('Y-m-d H:i:s'),
                'rental_fee' => 1000,
            ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors('vehicle_id');
    }

    public function test_can_book_vehicle_with_non_overlapping_dates(): void
    {
        // Create existing booking from day 0 to day 2
        Booking::factory()->create([
            'user_id' => $this->user->id,
            'vehicle_id' => $this->vehicle->id,
            'customer_id' => $this->customer->id,
            'scheduled_pickup' => now(),
            'scheduled_return' => now()->addDays(2),
            'status' => 'scheduled',
        ]);

        // Book for future dates (day 3 to day 5, no overlap)
        $response = $this->actingAs($this->user)
            ->postJson('/api/bookings', [
                'vehicle_id' => $this->vehicle->id,
                'customer_id' => $this->customer->id,
                'destination' => 'Test Destination',
                'scheduled_pickup' => now()->addDays(3)->format('Y-m-d H:i:s'),
                'scheduled_return' => now()->addDays(5)->format('Y-m-d H:i:s'),
                'rental_fee' => 1000,
            ]);

        $response->assertStatus(201)
            ->assertJsonStructure(['id', 'vehicle_id', 'customer_id']);
    }

    public function test_cancelled_bookings_dont_block_availability(): void
    {
        // Create cancelled booking
        Booking::factory()->create([
            'user_id' => $this->user->id,
            'vehicle_id' => $this->vehicle->id,
            'customer_id' => $this->customer->id,
            'scheduled_pickup' => now(),
            'scheduled_return' => now()->addDays(2),
            'status' => 'cancelled',
        ]);

        // Should be able to book same dates
        $response = $this->actingAs($this->user)
            ->postJson('/api/bookings', [
                'vehicle_id' => $this->vehicle->id,
                'customer_id' => $this->customer->id,
                'destination' => 'Test Destination',
                'scheduled_pickup' => now()->format('Y-m-d H:i:s'),
                'scheduled_return' => now()->addDays(2)->format('Y-m-d H:i:s'),
                'rental_fee' => 1000,
            ]);

        $response->assertStatus(201);
    }

    public function test_can_update_booking_to_non_overlapping_dates(): void
    {
        $booking = Booking::factory()->create([
            'user_id' => $this->user->id,
            'vehicle_id' => $this->vehicle->id,
            'customer_id' => $this->customer->id,
            'scheduled_pickup' => now()->addDays(10),
            'scheduled_return' => now()->addDays(12),
            'status' => 'scheduled',
        ]);

        // Create another booking to test against (day 5-7)
        Booking::factory()->create([
            'user_id' => $this->user->id,
            'vehicle_id' => $this->vehicle->id,
            'customer_id' => $this->customer->id,
            'scheduled_pickup' => now()->addDays(5),
            'scheduled_return' => now()->addDays(7),
            'status' => 'scheduled',
        ]);

        // Update to dates that don't conflict (day 8-9, between existing bookings)
        $response = $this->actingAs($this->user)
            ->putJson("/api/bookings/{$booking->id}", [
                'vehicle_id' => $this->vehicle->id,
                'customer_id' => $this->customer->id,
                'destination' => 'Updated Destination',
                'scheduled_pickup' => now()->addDays(8)->format('Y-m-d H:i:s'),
                'scheduled_return' => now()->addDays(9)->format('Y-m-d H:i:s'),
                'rental_fee' => 1500,
                'status' => 'scheduled',
            ]);

        $response->assertStatus(200);
    }

    public function test_booking_total_amount_calculated_correctly(): void
    {
        $booking = Booking::factory()->create([
            'user_id' => $this->user->id,
            'vehicle_id' => $this->vehicle->id,
            'customer_id' => $this->customer->id,
            'rental_fee' => 1000.00,
            'discount' => 100.00,
            'additional_charges' => 50.00,
        ]);

        $response = $this->actingAs($this->user)
            ->getJson("/api/bookings/{$booking->id}");

        $response->assertStatus(200)
            ->assertJson([
                'rental_fee' => '1000.00',
                'discount' => '100.00',
                'additional_charges' => '50.00',
                'total_amount' => 950.00, // 1000 - 100 + 50
            ]);
    }

    public function test_cannot_create_booking_with_past_dates(): void
    {
        $response = $this->actingAs($this->user)
            ->postJson('/api/bookings', [
                'vehicle_id' => $this->vehicle->id,
                'customer_id' => $this->customer->id,
                'destination' => 'Test Destination',
                'scheduled_pickup' => now()->subDays(5)->format('Y-m-d H:i:s'),
                'scheduled_return' => now()->subDays(2)->format('Y-m-d H:i:s'),
                'rental_fee' => 1000,
            ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['scheduled_pickup']);
    }
}
