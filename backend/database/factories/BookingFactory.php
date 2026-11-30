<?php

namespace Database\Factories;

use App\Models\Booking;
use App\Models\Customer;
use App\Models\User;
use App\Models\Vehicle;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Booking>
 */
class BookingFactory extends Factory
{
    protected $model = Booking::class;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $scheduledPickup = fake()->dateTimeBetween('+1 day', '+30 days');
        $scheduledReturn = fake()->dateTimeBetween($scheduledPickup, '+7 days');

        return [
            'user_id' => User::factory(),
            'customer_id' => Customer::factory(),
            'vehicle_id' => Vehicle::factory(),
            'destination' => fake()->city() . ', ' . fake()->state(),
            'scheduled_pickup' => $scheduledPickup,
            'scheduled_return' => $scheduledReturn,
            'rental_fee' => fake()->randomFloat(2, 1000, 10000),
            'discount' => fake()->randomFloat(2, 0, 500),
            'additional_charges' => fake()->randomFloat(2, 0, 1000),
            'status' => Booking::STATUS_SCHEDULED,
            'notes' => fake()->optional()->sentence(),
        ];
    }

    /**
     * Indicate that the booking is scheduled.
     */
    public function scheduled(): static
    {
        return $this->state(fn (array $attributes) => [
            'status' => Booking::STATUS_SCHEDULED,
        ]);
    }

    /**
     * Indicate that the booking is ongoing.
     */
    public function ongoing(): static
    {
        return $this->state(fn (array $attributes) => [
            'status' => Booking::STATUS_ONGOING,
            'scheduled_pickup' => now()->subDays(2),
            'scheduled_return' => now()->addDays(2),
        ]);
    }

    /**
     * Indicate that the booking is completed.
     */
    public function completed(): static
    {
        return $this->state(fn (array $attributes) => [
            'status' => Booking::STATUS_COMPLETED,
            'scheduled_pickup' => now()->subDays(10),
            'scheduled_return' => now()->subDays(5),
        ]);
    }

    /**
     * Indicate that the booking is cancelled.
     */
    public function cancelled(): static
    {
        return $this->state(fn (array $attributes) => [
            'status' => Booking::STATUS_CANCELLED,
        ]);
    }

    /**
     * Indicate that the booking belongs to a specific user.
     */
    public function forUser(User $user): static
    {
        return $this->state(fn (array $attributes) => [
            'user_id' => $user->id,
        ]);
    }

    /**
     * Indicate specific date range for the booking.
     */
    public function dateRange($pickup, $return): static
    {
        return $this->state(fn (array $attributes) => [
            'scheduled_pickup' => $pickup,
            'scheduled_return' => $return,
        ]);
    }
}
