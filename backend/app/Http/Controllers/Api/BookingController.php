<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Http\Requests\StoreBookingRequest;
use App\Http\Requests\UpdateBookingRequest;
use Illuminate\Http\Request;

class BookingController extends Controller
{
    public function index(Request $request)
    {
        $query = Booking::with(['customer', 'vehicle']);

        // Super admin sees all, regular admin sees only their own
        if (!$request->user()->isSuperAdmin()) {
            $query->where('user_id', $request->user()->id);
        }

        // Filter by status
        if ($request->has('status') && $request->status != '') {
            $query->where('status', $request->status);
        }

        // Filter by vehicle
        if ($request->has('vehicle_id') && $request->vehicle_id != '') {
            $query->where('vehicle_id', $request->vehicle_id);
        }

        // Filter by date range
        if ($request->has('start_date') && $request->has('end_date')) {
            $query->dateRange($request->start_date, $request->end_date);
        }

        $bookings = $query->orderBy('scheduled_pickup', 'desc')->get();

        return response()->json($bookings);
    }

    public function store(StoreBookingRequest $request)
    {
        $data = $request->validated();
        $data['user_id'] = $request->user()->id;
        
        $booking = Booking::create($data);
        $booking->load(['customer', 'vehicle']);

        return response()->json($booking, 201);
    }

    public function show(Request $request, Booking $booking)
    {
        // Check if user owns this booking or is super admin
        if (!$request->user()->isSuperAdmin() && $booking->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }
        
        $booking->load(['customer', 'vehicle']);
        return response()->json($booking);
    }

    public function update(UpdateBookingRequest $request, Booking $booking)
    {
        // Check if user owns this booking or is super admin
        if (!$request->user()->isSuperAdmin() && $booking->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }
        
        $booking->update($request->validated());
        $booking->load(['customer', 'vehicle']);

        return response()->json($booking);
    }

    public function destroy(Request $request, Booking $booking)
    {
        // Check if user owns this booking or is super admin
        if (!$request->user()->isSuperAdmin() && $booking->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }
        
        $booking->delete();
        return response()->json(null, 204);
    }

    public function cancel(Request $request, Booking $booking)
    {
        // Check if user owns this booking or is super admin
        if (!$request->user()->isSuperAdmin() && $booking->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }
        
        $booking->update(['status' => Booking::STATUS_CANCELLED]);
        return response()->json($booking);
    }
}
