<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\VehicleController;
use App\Http\Controllers\Api\CustomerController;
use App\Http\Controllers\Api\BookingController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\AdminController;
use App\Http\Controllers\Api\DashboardController;

// Public routes with rate limiting
Route::post('/login', [AuthController::class, 'login'])
    ->middleware('throttle:login');

// Protected routes with API rate limiting and active user check
Route::middleware(['auth:sanctum', 'active', 'throttle:api'])->group(function () {
    // Auth routes
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);
    
    // Dashboard routes
    Route::get('dashboard/revenue', [DashboardController::class, 'getRevenueData']);
    Route::get('dashboard/stats', [DashboardController::class, 'getEnhancedStats']);
    Route::get('dashboard/top-vehicles', [DashboardController::class, 'getTopVehicles']);
    Route::post('dashboard/goal', [DashboardController::class, 'updateMonthlyGoal']);
    
    // Admin management (super admin only) - stricter rate limiting
    Route::middleware('throttle:admin')->group(function () {
        Route::apiResource('admin/users', AdminController::class);
        Route::post('admin/users/{user}/toggle-status', [AdminController::class, 'toggleStatus']);
    });
    
    // Vehicle routes
    Route::apiResource('vehicles', VehicleController::class);
    
    // Customer routes
    Route::get('customers/find', [CustomerController::class, 'findByContact']);
    Route::apiResource('customers', CustomerController::class);
    
    // Booking routes with rate limiting on creation
    Route::get('bookings', [BookingController::class, 'index']);
    Route::get('bookings/{booking}', [BookingController::class, 'show']);
    Route::post('bookings', [BookingController::class, 'store'])
        ->middleware('throttle:create');
    Route::put('bookings/{booking}', [BookingController::class, 'update']);
    Route::patch('bookings/{booking}', [BookingController::class, 'update']);
    Route::delete('bookings/{booking}', [BookingController::class, 'destroy']);
    Route::post('bookings/{booking}/cancel', [BookingController::class, 'cancel']);
    
    // Get available vehicles for date range
    Route::get('vehicles-available', [VehicleController::class, 'available']);
});
