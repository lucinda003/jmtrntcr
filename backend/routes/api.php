<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\VehicleController;
use App\Http\Controllers\Api\CustomerController;
use App\Http\Controllers\Api\BookingController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\AdminController;

// Public routes
Route::post('/login', [AuthController::class, 'login']);

// Protected routes
Route::middleware('auth:sanctum')->group(function () {
    // Auth routes
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);
    
    // Admin management (super admin only)
    Route::apiResource('admin/users', AdminController::class);
    Route::post('admin/users/{user}/toggle-status', [AdminController::class, 'toggleStatus']);
    
    // Vehicle routes
    Route::apiResource('vehicles', VehicleController::class);
    
    // Customer routes
    Route::apiResource('customers', CustomerController::class);
    
    // Booking routes
    Route::apiResource('bookings', BookingController::class);
    Route::post('bookings/{booking}/cancel', [BookingController::class, 'cancel']);
    
    // Get available vehicles for date range
    Route::get('vehicles-available', function (Request $request) {
        $pickup = $request->input('pickup');
        $return = $request->input('return');
        $excludeBooking = $request->input('exclude_booking');

        $bookedVehicleIds = \App\Models\Booking::active()
            ->when($excludeBooking, function($q) use ($excludeBooking) {
                $q->where('id', '!=', $excludeBooking);
            })
            ->where(function($query) use ($pickup, $return) {
                $query->whereBetween('scheduled_pickup', [$pickup, $return])
                    ->orWhereBetween('scheduled_return', [$pickup, $return])
                    ->orWhere(function($q) use ($pickup, $return) {
                        $q->where('scheduled_pickup', '<=', $pickup)
                          ->where('scheduled_return', '>=', $return);
                    });
            })
            ->pluck('vehicle_id');

        $availableVehicles = \App\Models\Vehicle::whereNotIn('id', $bookedVehicleIds)
            ->where('status', 'available')
            ->get();

        return response()->json($availableVehicles);
    });
});
