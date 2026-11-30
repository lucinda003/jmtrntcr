<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\Customer;
use App\Models\User;
use App\Models\Vehicle;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuthorizationTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_only_see_own_vehicles(): void
    {
        $admin1 = User::factory()->admin()->create();
        $admin2 = User::factory()->admin()->create();

        Vehicle::factory()->create(['user_id' => $admin1->id]);
        Vehicle::factory()->create(['user_id' => $admin2->id]);

        $response = $this->actingAs($admin1)->getJson('/api/vehicles');

        $response->assertStatus(200);
        $vehicles = $response->json();
        
        $this->assertCount(1, $vehicles['data'] ?? $vehicles);
        $this->assertEquals($admin1->id, ($vehicles['data'][0]['user_id'] ?? $vehicles[0]['user_id']));
    }

    public function test_super_admin_can_see_all_vehicles(): void
    {
        $superAdmin = User::factory()->superAdmin()->create();
        $admin = User::factory()->admin()->create();

        Vehicle::factory()->create(['user_id' => $superAdmin->id]);
        Vehicle::factory()->create(['user_id' => $admin->id]);

        $response = $this->actingAs($superAdmin)->getJson('/api/vehicles');

        $response->assertStatus(200);
        $vehicles = $response->json();
        
        $this->assertCount(2, $vehicles['data'] ?? $vehicles);
    }

    public function test_cannot_access_other_admin_booking(): void
    {
        $admin1 = User::factory()->admin()->create();
        $admin2 = User::factory()->admin()->create();

        $booking = Booking::factory()->create([
            'user_id' => $admin1->id,
            'vehicle_id' => Vehicle::factory()->create(['user_id' => $admin1->id])->id,
            'customer_id' => Customer::factory()->create(['user_id' => $admin1->id])->id,
        ]);

        $response = $this->actingAs($admin2)
            ->getJson("/api/bookings/{$booking->id}");

        $response->assertStatus(403);
    }

    public function test_super_admin_can_access_any_booking(): void
    {
        $superAdmin = User::factory()->superAdmin()->create();
        $admin = User::factory()->admin()->create();

        $booking = Booking::factory()->create([
            'user_id' => $admin->id,
            'vehicle_id' => Vehicle::factory()->create(['user_id' => $admin->id])->id,
            'customer_id' => Customer::factory()->create(['user_id' => $admin->id])->id,
        ]);

        $response = $this->actingAs($superAdmin)
            ->getJson("/api/bookings/{$booking->id}");

        $response->assertStatus(200);
    }

    public function test_only_super_admin_can_manage_users(): void
    {
        $admin = User::factory()->admin()->create();

        $response = $this->actingAs($admin)
            ->getJson('/api/admin/users');

        $response->assertStatus(403);
    }

    public function test_super_admin_can_manage_users(): void
    {
        $superAdmin = User::factory()->superAdmin()->create();

        $response = $this->actingAs($superAdmin)
            ->getJson('/api/admin/users');

        $response->assertStatus(200);
    }

    public function test_admin_can_only_see_own_customers(): void
    {
        $admin1 = User::factory()->admin()->create();
        $admin2 = User::factory()->admin()->create();

        Customer::factory()->create(['user_id' => $admin1->id]);
        Customer::factory()->create(['user_id' => $admin2->id]);

        $response = $this->actingAs($admin1)->getJson('/api/customers');

        $response->assertStatus(200);
        $customers = $response->json();
        
        $this->assertCount(1, $customers['data'] ?? $customers);
        $this->assertEquals($admin1->id, ($customers['data'][0]['user_id'] ?? $customers[0]['user_id']));
    }

    public function test_admin_can_only_see_own_bookings(): void
    {
        $admin1 = User::factory()->admin()->create();
        $admin2 = User::factory()->admin()->create();

        Booking::factory()->create([
            'user_id' => $admin1->id,
            'vehicle_id' => Vehicle::factory()->create(['user_id' => $admin1->id])->id,
            'customer_id' => Customer::factory()->create(['user_id' => $admin1->id])->id,
        ]);
        
        Booking::factory()->create([
            'user_id' => $admin2->id,
            'vehicle_id' => Vehicle::factory()->create(['user_id' => $admin2->id])->id,
            'customer_id' => Customer::factory()->create(['user_id' => $admin2->id])->id,
        ]);

        $response = $this->actingAs($admin1)->getJson('/api/bookings');

        $response->assertStatus(200);
        $bookings = $response->json();
        
        $this->assertCount(1, $bookings['data'] ?? $bookings);
        $this->assertEquals($admin1->id, ($bookings['data'][0]['user_id'] ?? $bookings[0]['user_id']));
    }

    public function test_cannot_update_other_admin_vehicle(): void
    {
        $admin1 = User::factory()->admin()->create();
        $admin2 = User::factory()->admin()->create();

        $vehicle = Vehicle::factory()->create(['user_id' => $admin1->id]);

        $response = $this->actingAs($admin2)
            ->putJson("/api/vehicles/{$vehicle->id}", [
                'name' => 'Updated Vehicle',
                'plate_number' => 'ABC-1234',
                'status' => 'available',
            ]);

        $response->assertStatus(403);
    }

    public function test_cannot_delete_other_admin_customer(): void
    {
        $admin1 = User::factory()->admin()->create();
        $admin2 = User::factory()->admin()->create();

        $customer = Customer::factory()->create(['user_id' => $admin1->id]);

        $response = $this->actingAs($admin2)
            ->deleteJson("/api/customers/{$customer->id}");

        $response->assertStatus(403);
    }
}
