<?php

namespace Database\Factories;

use App\Models\User;
use App\Models\Vehicle;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Vehicle>
 */
class VehicleFactory extends Factory
{
    protected $model = Vehicle::class;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $vehicleTypes = [
            'Toyota Vios',
            'Honda City',
            'Mitsubishi Mirage',
            'Toyota Innova',
            'Ford Ranger',
            'Nissan Navara',
            'Hyundai Accent',
            'Mazda 3',
        ];

        return [
            'user_id' => User::factory(),
            'name' => fake()->randomElement($vehicleTypes),
            'plate_number' => strtoupper(fake()->bothify('???-####')),
            'status' => 'available',
            'odometer' => fake()->numberBetween(5000, 150000),
            'notes' => fake()->optional()->sentence(),
        ];
    }

    /**
     * Indicate that the vehicle is available.
     */
    public function available(): static
    {
        return $this->state(fn (array $attributes) => [
            'status' => 'available',
        ]);
    }

    /**
     * Indicate that the vehicle is unavailable.
     */
    public function unavailable(): static
    {
        return $this->state(fn (array $attributes) => [
            'status' => 'unavailable',
        ]);
    }

    /**
     * Indicate that the vehicle is under maintenance.
     */
    public function maintenance(): static
    {
        return $this->state(fn (array $attributes) => [
            'status' => 'maintenance',
        ]);
    }

    /**
     * Indicate that the vehicle belongs to a specific user.
     */
    public function forUser(User $user): static
    {
        return $this->state(fn (array $attributes) => [
            'user_id' => $user->id,
        ]);
    }
}
