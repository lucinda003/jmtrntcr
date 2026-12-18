<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Http\Requests\StoreBookingRequest;
use App\Http\Requests\UpdateBookingRequest;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class BookingController extends Controller
{
    public function index(Request $request)
    {
        $query = Booking::with(['customer', 'vehicle']);

        // Super admin sees all, regular admin sees only their own
        if (!$request->user()->isSuperAdmin()) {
            $query->where('user_id', $request->user()->id);
        }

        // Support exact status filters and grouped status tabs in the bookings list.
        if ($request->filled('status')) {
            $query->where('status', $request->status);
        } elseif ($request->has('statuses')) {
            $statuses = $request->input('statuses', []);
            $statuses = is_array($statuses) ? $statuses : [$statuses];
            $statuses = array_values(array_intersect(
                $statuses,
                ['scheduled', 'ongoing', 'completed', 'cancelled']
            ));
            $query->whereIn('status', $statuses);
        }

        // Filter by vehicle
        if ($request->has('vehicle_id') && $request->vehicle_id != '') {
            $query->where('vehicle_id', $request->vehicle_id);
        }

        // Filter by date range
        if ($request->has('start_date') && $request->has('end_date')) {
            $query->dateRange($request->start_date, $request->end_date);
        }

        // Add pagination (10 items per page)
        $bookings = $query->orderBy('scheduled_pickup', 'desc')->paginate(10);

        return response()->json($bookings);
    }

    public function store(StoreBookingRequest $request)
    {
        try {
            return DB::transaction(function () use ($request) {
                $data = $request->validated();
                $data['user_id'] = $request->user()->id;
                
                // Double-check availability within transaction to prevent race conditions
                $conflict = Booking::where('vehicle_id', $data['vehicle_id'])
                    ->active()
                    ->where(function($query) use ($data) {
                        $query->whereBetween('scheduled_pickup', [$data['scheduled_pickup'], $data['scheduled_return']])
                            ->orWhereBetween('scheduled_return', [$data['scheduled_pickup'], $data['scheduled_return']])
                            ->orWhere(function($q) use ($data) {
                                $q->where('scheduled_pickup', '<=', $data['scheduled_pickup'])
                                  ->where('scheduled_return', '>=', $data['scheduled_return']);
                            });
                    })
                    ->exists();
                
                if ($conflict) {
                    \Log::warning('Booking conflict detected during creation', [
                        'vehicle_id' => $data['vehicle_id'],
                        'user_id' => $request->user()->id,
                        'pickup' => $data['scheduled_pickup'],
                        'return' => $data['scheduled_return'],
                    ]);
                    
                    return response()->json([
                        'message' => 'Vehicle is not available for the selected dates.',
                        'errors' => ['vehicle_id' => ['Vehicle is not available for the selected dates.']]
                    ], 422);
                }
                
                $booking = Booking::create($data);
                $booking->load(['customer', 'vehicle']);
                
                \Log::info('Booking created successfully', [
                    'booking_id' => $booking->id,
                    'user_id' => $request->user()->id,
                    'vehicle_id' => $booking->vehicle_id,
                    'customer_id' => $booking->customer_id,
                ]);

                return response()->json($booking, 201);
            });
        } catch (\Exception $e) {
            \Log::error('Failed to create booking', [
                'error' => $e->getMessage(),
                'user_id' => $request->user()->id,
                'data' => $request->validated(),
            ]);
            
            return response()->json([
                'message' => 'Failed to create booking. Please try again.',
            ], 500);
        }
    }

    public function show(Request $request, Booking $booking)
    {
        // Check if user owns this booking or is super admin
        if (!$request->user()->isSuperAdmin() && $booking->user_id !== $request->user()->id) {
            \Log::warning('Unauthorized booking access attempt', [
                'user_id' => $request->user()->id,
                'booking_id' => $booking->id,
                'ip' => $request->ip(),
            ]);
            
            return response()->json(['message' => 'Unauthorized'], 403);
        }
        
        $booking->load(['customer', 'vehicle']);
        return response()->json($booking);
    }

    public function update(UpdateBookingRequest $request, Booking $booking)
    {
        // Check if user owns this booking or is super admin
        if (!$request->user()->isSuperAdmin() && $booking->user_id !== $request->user()->id) {
            \Log::warning('Unauthorized booking update attempt', [
                'user_id' => $request->user()->id,
                'booking_id' => $booking->id,
                'ip' => $request->ip(),
            ]);
            
            return response()->json(['message' => 'Unauthorized'], 403);
        }
        
        try {
            $booking->update($request->validated());
            $booking->load(['customer', 'vehicle']);
            
            \Log::info('Booking updated', [
                'booking_id' => $booking->id,
                'user_id' => $request->user()->id,
            ]);

            return response()->json($booking);
        } catch (\Exception $e) {
            \Log::error('Failed to update booking', [
                'error' => $e->getMessage(),
                'booking_id' => $booking->id,
                'user_id' => $request->user()->id,
            ]);
            
            return response()->json([
                'message' => 'Failed to update booking. Please try again.',
            ], 500);
        }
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
