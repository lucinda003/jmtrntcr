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
        
        // Add pagination (15 items per page)
        $vehicles = $query->paginate(15);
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
                    $query->whereBetween('scheduled_pickup', [$pickup, $return])
                        ->orWhereBetween('scheduled_return', [$pickup, $return])
                        ->orWhere(function($q) use ($pickup, $return) {
                            $q->where('scheduled_pickup', '<=', $pickup)
                              ->where('scheduled_return', '>=', $return);
                        });
                })
                ->pluck('vehicle_id');

            $query = Vehicle::whereNotIn('id', $bookedVehicleIds)
                ->where('status', 'available');
            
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
