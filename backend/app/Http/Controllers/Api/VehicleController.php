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
        
        $vehicles = $query->get();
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
}
