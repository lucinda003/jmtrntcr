# JMT Car Rental - Testing Guide

## Overview

This guide provides comprehensive testing procedures for the JMT Car Rental application before deployment to production.

## Test Environment Setup

### Prerequisites
```bash
# Backend testing
cd backend
composer install
cp .env.example .env.testing
php artisan key:generate --env=testing

# Configure test database in .env.testing
# Use SQLite in memory for fast tests
DB_CONNECTION=sqlite
DB_DATABASE=:memory:
```

### Run Tests
```bash
# Run all tests
php artisan test

# Run with coverage
php artisan test --coverage

# Run specific test file
php artisan test tests/Feature/BookingTest.php

# Run specific test method
php artisan test --filter test_cannot_book_unavailable_vehicle
```

---

## Critical Test Cases

### 1. Authentication Tests

**Test File:** `tests/Feature/AuthTest.php`

```php
<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_login_with_valid_credentials()
    {
        $user = User::factory()->create([
            'email' => 'test@example.com',
            'password' => bcrypt('password123'),
            'is_active' => true,
        ]);

        $response = $this->postJson('/api/login', [
            'email' => 'test@example.com',
            'password' => 'password123',
        ]);

        $response->assertStatus(200)
            ->assertJsonStructure([
                'user' => ['id', 'name', 'email', 'role'],
                'token',
            ]);
    }

    public function test_login_fails_with_invalid_credentials()
    {
        $response = $this->postJson('/api/login', [
            'email' => 'wrong@example.com',
            'password' => 'wrongpassword',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors('email');
    }

    public function test_cannot_login_with_disabled_account()
    {
        $user = User::factory()->create([
            'email' => 'disabled@example.com',
            'password' => bcrypt('password123'),
            'is_active' => false,
        ]);

        $response = $this->postJson('/api/login', [
            'email' => 'disabled@example.com',
            'password' => 'password123',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors('email');
    }

    public function test_login_rate_limiting_works()
    {
        // Attempt 6 failed logins (limit is 5 per minute)
        for ($i = 0; $i < 6; $i++) {
            $response = $this->postJson('/api/login', [
                'email' => 'test@example.com',
                'password' => 'wrongpassword',
            ]);

            if ($i < 5) {
                $response->assertStatus(422);
            } else {
                $response->assertStatus(429); // Too Many Requests
            }
        }
    }

    public function test_user_can_logout()
    {
        $user = User::factory()->create();
        $token = $user->createToken('test-token')->plainTextToken;

        $response = $this->withHeader('Authorization', "Bearer $token")
            ->postJson('/api/logout');

        $response->assertStatus(200);

        // Token should be deleted
        $this->assertDatabaseMissing('personal_access_tokens', [
            'tokenable_id' => $user->id,
        ]);
    }
}
```

### 2. Booking Conflict Tests

**Test File:** `tests/Feature/BookingTest.php`

```php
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

        $this->user = User::factory()->create(['role' => 'admin']);
        $this->vehicle = Vehicle::factory()->create([
            'user_id' => $this->user->id,
            'status' => 'available',
        ]);
        $this->customer = Customer::factory()->create([
            'user_id' => $this->user->id,
        ]);
    }

    public function test_cannot_book_vehicle_with_overlapping_dates()
    {
        // Create existing booking
        Booking::factory()->create([
            'user_id' => $this->user->id,
            'vehicle_id' => $this->vehicle->id,
            'customer_id' => $this->customer->id,
            'scheduled_pickup' => now(),
            'scheduled_return' => now()->addDays(3),
            'status' => 'scheduled',
        ]);

        // Attempt overlapping booking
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

    public function test_can_book_vehicle_with_non_overlapping_dates()
    {
        // Create existing booking
        Booking::factory()->create([
            'user_id' => $this->user->id,
            'vehicle_id' => $this->vehicle->id,
            'customer_id' => $this->customer->id,
            'scheduled_pickup' => now(),
            'scheduled_return' => now()->addDays(2),
            'status' => 'scheduled',
        ]);

        // Book for future dates (no overlap)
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

    public function test_cancelled_bookings_dont_block_availability()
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

    public function test_can_update_booking_to_non_overlapping_dates()
    {
        $booking = Booking::factory()->create([
            'user_id' => $this->user->id,
            'vehicle_id' => $this->vehicle->id,
            'customer_id' => $this->customer->id,
            'scheduled_pickup' => now()->addDays(10),
            'scheduled_return' => now()->addDays(12),
            'status' => 'scheduled',
        ]);

        // Create another booking to test against
        Booking::factory()->create([
            'user_id' => $this->user->id,
            'vehicle_id' => $this->vehicle->id,
            'customer_id' => $this->customer->id,
            'scheduled_pickup' => now()->addDays(5),
            'scheduled_return' => now()->addDays(7),
            'status' => 'scheduled',
        ]);

        // Update to dates that don't conflict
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
}
```

### 3. Authorization Tests

**Test File:** `tests/Feature/AuthorizationTest.php`

```php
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

    public function test_admin_can_only_see_own_vehicles()
    {
        $admin1 = User::factory()->create(['role' => 'admin']);
        $admin2 = User::factory()->create(['role' => 'admin']);

        Vehicle::factory()->create(['user_id' => $admin1->id]);
        Vehicle::factory()->create(['user_id' => $admin2->id]);

        $response = $this->actingAs($admin1)->getJson('/api/vehicles');

        $response->assertStatus(200);
        $vehicles = $response->json();
        
        $this->assertCount(1, $vehicles);
        $this->assertEquals($admin1->id, $vehicles[0]['user_id']);
    }

    public function test_super_admin_can_see_all_vehicles()
    {
        $superAdmin = User::factory()->create(['role' => 'super_admin']);
        $admin = User::factory()->create(['role' => 'admin']);

        Vehicle::factory()->create(['user_id' => $superAdmin->id]);
        Vehicle::factory()->create(['user_id' => $admin->id]);

        $response = $this->actingAs($superAdmin)->getJson('/api/vehicles');

        $response->assertStatus(200);
        $vehicles = $response->json();
        
        $this->assertCount(2, $vehicles);
    }

    public function test_cannot_access_other_admin_booking()
    {
        $admin1 = User::factory()->create(['role' => 'admin']);
        $admin2 = User::factory()->create(['role' => 'admin']);

        $booking = Booking::factory()->create([
            'user_id' => $admin1->id,
            'vehicle_id' => Vehicle::factory()->create(['user_id' => $admin1->id])->id,
            'customer_id' => Customer::factory()->create(['user_id' => $admin1->id])->id,
        ]);

        $response = $this->actingAs($admin2)
            ->getJson("/api/bookings/{$booking->id}");

        $response->assertStatus(403);
    }

    public function test_only_super_admin_can_manage_users()
    {
        $admin = User::factory()->create(['role' => 'admin']);

        $response = $this->actingAs($admin)
            ->getJson('/api/admin/users');

        $response->assertStatus(403);
    }

    public function test_super_admin_can_manage_users()
    {
        $superAdmin = User::factory()->create(['role' => 'super_admin']);

        $response = $this->actingAs($superAdmin)
            ->getJson('/api/admin/users');

        $response->assertStatus(200);
    }
}
```

---

## Manual Testing Checklist

### Pre-Deployment Testing

#### 1. Authentication & Authorization
- [ ] Can login with valid credentials
- [ ] Cannot login with invalid credentials
- [ ] Cannot login with disabled account
- [ ] Rate limiting works (try 10 login attempts)
- [ ] Can logout successfully
- [ ] Token expires after 24 hours
- [ ] Admin can only see own data
- [ ] Super admin can see all data
- [ ] Cannot access unauthorized resources (returns 403)

#### 2. Vehicle Management
- [ ] Can create vehicle
- [ ] Can view vehicle list
- [ ] Can update vehicle
- [ ] Can delete vehicle
- [ ] Input sanitization works (try `<script>alert(1)</script>` in notes)
- [ ] Validation works (try invalid data)

#### 3. Customer Management
- [ ] Can create customer
- [ ] Can view customer list
- [ ] Can update customer
- [ ] Can delete customer
- [ ] Email validation works
- [ ] Input sanitization works

#### 4. Booking Management
- [ ] Can create booking
- [ ] Can view booking list
- [ ] Can update booking
- [ ] Can cancel booking
- [ ] Cannot book unavailable vehicle
- [ ] Cannot create overlapping bookings
- [ ] Cancelled bookings don't block availability
- [ ] Can filter bookings by status
- [ ] Can filter bookings by vehicle
- [ ] Can filter bookings by date range
- [ ] Booking total amount calculated correctly

#### 5. API Rate Limiting
- [ ] Login rate limited (5 per minute per IP)
- [ ] API calls rate limited (100 per minute for authenticated)
- [ ] Returns 429 status when limited
- [ ] Returns Retry-After header

#### 6. Error Handling
- [ ] 404 for non-existent resources
- [ ] 422 for validation errors
- [ ] 500 errors handled gracefully
- [ ] No stack traces in production (APP_DEBUG=false)

#### 7. CORS
- [ ] Frontend can access API
- [ ] Other domains blocked (test with curl)

#### 8. Security
- [ ] HTTPS enforced
- [ ] Secure headers present (X-Frame-Options, etc.)
- [ ] No SQL injection (try `'; DROP TABLE users--`)
- [ ] No XSS (try `<img src=x onerror=alert(1)>`)
- [ ] Mass assignment protected
- [ ] File permissions correct (755 for directories, 644 for files)

#### 9. Performance
- [ ] API response time < 500ms
- [ ] Dashboard loads in < 2 seconds
- [ ] No N+1 query problems
- [ ] Database queries optimized

#### 10. Database
- [ ] Migrations run successfully
- [ ] Relationships work correctly
- [ ] Soft deletes work
- [ ] Indexes present on foreign keys and frequently queried columns

---

## Load Testing

### Using Apache Bench

```bash
# Test health endpoint
ab -n 1000 -c 10 https://your-domain.com/up

# Test authenticated endpoint (need token)
ab -n 100 -c 10 \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  https://your-domain.com/api/vehicles
```

### Expected Results
- **Requests per second**: > 100 (for health endpoint)
- **Mean response time**: < 500ms
- **Failed requests**: 0

---

## Browser Testing

### Browsers to Test
- [ ] Chrome (latest)
- [ ] Firefox (latest)
- [ ] Safari (if applicable)
- [ ] Edge (latest)
- [ ] Mobile Safari (iOS)
- [ ] Mobile Chrome (Android)

### Test Scenarios
- [ ] Login page displays correctly
- [ ] Dashboard loads without errors
- [ ] All pages navigate correctly
- [ ] Forms submit correctly
- [ ] Validation messages display
- [ ] Loading states show
- [ ] Error states show
- [ ] No console errors

---

## Deployment Testing

### Immediately After Deployment

```bash
# 1. Health check
curl https://your-domain.com/up
# Expected: 200 OK

# 2. API check (should require auth)
curl https://your-domain.com/api/vehicles
# Expected: 401 Unauthorized

# 3. Login check
curl -X POST https://your-domain.com/api/login \
  -H "Content-Type: application/json" \
  -d '{"email":"your-email","password":"your-password"}'
# Expected: 200 with token

# 4. Rate limiting check
for i in {1..10}; do
  curl -X POST https://your-domain.com/api/login \
    -H "Content-Type: application/json" \
    -d '{"email":"test@test.com","password":"wrong"}' \
    -w "\nStatus: %{http_code}\n"
done
# Expected: First 5 return 422, then 429

# 5. CORS check
curl -H "Origin: https://unauthorized-domain.com" \
     -H "Access-Control-Request-Method: GET" \
     -X OPTIONS https://your-domain.com/api/vehicles
# Expected: No Access-Control-Allow-Origin header

# 6. Security headers check
curl -I https://your-domain.com
# Expected: X-Frame-Options, X-Content-Type-Options, etc.

# 7. Database connectivity
php artisan tinker
>>> DB::connection()->getPdo();
# Expected: PDO object

# 8. Test CRUD operations (via frontend)
# - Login
# - Create vehicle
# - Create customer  
# - Create booking
# - Verify booking conflict prevention
```

---

## Regression Testing

### Before Each Release

Run full test suite:
```bash
php artisan test
```

Expected: **All tests passing**

### Manual Smoke Tests

After deployment:
1. [ ] Can login
2. [ ] Dashboard loads
3. [ ] Can create booking
4. [ ] Booking conflict prevention works
5. [ ] Can view reports
6. [ ] Can logout

---

## Test Data

### Create Test Users

```php
php artisan tinker

// Super Admin
$superAdmin = new App\Models\User();
$superAdmin->name = 'Test Super Admin';
$superAdmin->email = 'test-superadmin@example.com';
$superAdmin->password = bcrypt('TestPassword123!');
$superAdmin->role = 'super_admin';
$superAdmin->is_active = true;
$superAdmin->save();

// Regular Admin
$admin = new App\Models\User();
$admin->name = 'Test Admin';
$admin->email = 'test-admin@example.com';
$admin->password = bcrypt('TestPassword123!');
$admin->role = 'admin';
$admin->is_active = true;
$admin->save();
```

---

## Troubleshooting Tests

### Tests Failing?

**Database issues:**
```bash
php artisan migrate:fresh --env=testing
php artisan test
```

**Cache issues:**
```bash
php artisan config:clear
php artisan cache:clear
php artisan test
```

**Permission issues:**
```bash
chmod -R 775 storage bootstrap/cache
php artisan test
```

---

## Continuous Integration

### GitHub Actions Example

`.github/workflows/tests.yml`:

```yaml
name: Tests

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    
    steps:
    - uses: actions/checkout@v2
    
    - name: Setup PHP
      uses: shivammathur/setup-php@v2
      with:
        php-version: 8.3
        extensions: pdo, pdo_sqlite, mbstring
    
    - name: Install Dependencies
      run: composer install --no-interaction --prefer-dist
    
    - name: Run Tests
      run: php artisan test
```

---

**Remember: Testing is not optional for production deployment!**
