<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Vehicle;
use App\Http\Requests\StoreVehicleRequest;
use App\Http\Requests\UpdateVehicleRequest;

class VehicleController extends Controller
{
    public function index(Request $request)
    {
        $query = Vehicle::query();
        
        // Super admin sees all, regular admin sees only their own
        if (!$request->user()->isSuperAdmin()) {
            $query->where('user_id', $request->user()->id);
        }
        
        // Add pagination (10 items per page)
        $vehicles = $query->paginate(10);
        
        // Add upcoming booking info to each vehicle
        $vehicles->getCollection()->transform(function ($vehicle) {
            // Get the LATEST upcoming booking (by return date, not pickup)
            // This shows when the vehicle is truly available again
            $upcomingBooking = $vehicle->bookings()
                ->whereIn('status', ['scheduled', 'ongoing'])
                ->where('scheduled_return', '>', now())
                ->orderBy('scheduled_return', 'desc')  // Get latest return date
                ->first(['id', 'scheduled_pickup', 'scheduled_return', 'customer_id']);
            
            if ($upcomingBooking) {
                $vehicle->upcoming_booking = [
                    'pickup_date' => $upcomingBooking->scheduled_pickup,
                    'return_date' => $upcomingBooking->scheduled_return,
                ];
            } else {
                $vehicle->upcoming_booking = null;
            }
            
            return $vehicle;
        });
        
        return response()->json($vehicles);
    }

    public function store(StoreVehicleRequest $request)
    {
        $data = $request->validated();
        $data['user_id'] = $request->user()->id;
        
        $vehicle = Vehicle::create($data);
        return response()->json($vehicle, 201);
    }

    public function show(Request $request, Vehicle $vehicle)
    {
        // Check if user owns this vehicle or is super admin
        if (!$request->user()->isSuperAdmin() && $vehicle->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }
        
        return response()->json($vehicle);
    }

    public function update(UpdateVehicleRequest $request, Vehicle $vehicle)
    {
        // Check if user owns this vehicle or is super admin
        if (!$request->user()->isSuperAdmin() && $vehicle->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }
        
        $vehicle->update($request->validated());
        return response()->json($vehicle);
    }

    public function destroy(Request $request, Vehicle $vehicle)
    {
        // Check if user owns this vehicle or is super admin
        if (!$request->user()->isSuperAdmin() && $vehicle->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }
        
        $vehicle->delete();
        return response()->json(null, 204);
    }
    
    /**
     * Get available vehicles for a date range
     */
    public function available(Request $request)
    {
        try {
            $request->validate([
                'pickup' => 'required|date',
                'return' => 'required|date|after:pickup',
                'exclude_booking' => 'nullable|integer|exists:bookings,id',
            ]);
            
            $pickup = $request->input('pickup');
            $return = $request->input('return');
            $excludeBooking = $request->input('exclude_booking');

            $bookedVehicleIds = \App\Models\Booking::active()
                ->when($excludeBooking, function($q) use ($excludeBooking) {
                    $q->where('id', '!=', $excludeBooking);
                })
                ->where(function($query) use ($pickup, $return) {
                    // Check for overlap: existing booking conflicts if:
                    // - Existing pickup is before new return AND
                    // - Existing return is after new pickup
                    $query->where('scheduled_pickup', '<', $return)
                          ->where('scheduled_return', '>', $pickup);
                })
                ->pluck('vehicle_id');

            $query = Vehicle::whereNotIn('id', $bookedVehicleIds)
                ->whereIn('status', ['available', 'booked']);
            
            // Super admin sees all, regular admin sees only their own
            if (!$request->user()->isSuperAdmin()) {
                $query->where('user_id', $request->user()->id);
            }
            
            $availableVehicles = $query->get();

            return response()->json($availableVehicles);
        } catch (\Exception $e) {
            \Log::error('Failed to fetch available vehicles', [
                'error' => $e->getMessage(),
                'user_id' => $request->user()->id,
            ]);
            
            return response()->json([
                'message' => 'Failed to fetch available vehicles. Please try again.',
            ], 500);
        }
    }
}
