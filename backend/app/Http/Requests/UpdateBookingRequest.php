<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use App\Models\Booking;

class UpdateBookingRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'customer_id' => 'sometimes|required|exists:customers,id',
            'vehicle_id' => 'sometimes|required|exists:vehicles,id',
            'destination' => 'sometimes|required|string|max:255',
            'scheduled_pickup' => 'sometimes|required|date',
            'scheduled_return' => 'sometimes|required|date|after:scheduled_pickup',
            'rental_fee' => 'sometimes|required|numeric|min:0',
            'reservation_fee' => 'nullable|numeric|min:0',
            'carwash_fee' => 'nullable|numeric|min:0',
            'discount' => 'nullable|numeric|min:0',
            'additional_charges' => 'nullable|numeric|min:0',
            'status' => 'sometimes|required|in:scheduled,ongoing,completed,cancelled',
            'notes' => 'nullable|string|max:5000',
        ];
    }
    
    /**
     * Prepare the data for validation.
     */
    protected function prepareForValidation()
    {
        // Sanitize text inputs to prevent XSS
        if ($this->has('notes')) {
            $this->merge([
                'notes' => strip_tags($this->notes),
            ]);
        }
        if ($this->has('destination')) {
            $this->merge([
                'destination' => strip_tags($this->destination),
            ]);
        }
    }

    public function withValidator($validator)
    {
        $validator->after(function ($validator) {
            // Only check vehicle availability if dates or vehicle are being updated
            if ($this->hasAny(['vehicle_id', 'scheduled_pickup', 'scheduled_return']) && $this->vehicleIsUnavailable()) {
                $validator->errors()->add('vehicle_id', 'Vehicle is not available for the selected dates.');
            }
        });
    }

    protected function vehicleIsUnavailable()
    {
        $vehicleId = $this->vehicle_id ?? $this->booking->vehicle_id;
        $scheduledPickup = $this->scheduled_pickup ?? $this->booking->scheduled_pickup;
        $scheduledReturn = $this->scheduled_return ?? $this->booking->scheduled_return;

        return Booking::where('vehicle_id', $vehicleId)
            ->where('id', '!=', $this->booking->id)
            ->active()
            ->where(function($query) use ($scheduledPickup, $scheduledReturn) {
                $query->whereBetween('scheduled_pickup', [$scheduledPickup, $scheduledReturn])
                    ->orWhereBetween('scheduled_return', [$scheduledPickup, $scheduledReturn])
                    ->orWhere(function($q) use ($scheduledPickup, $scheduledReturn) {
                        $q->where('scheduled_pickup', '<=', $scheduledPickup)
                          ->where('scheduled_return', '>=', $scheduledReturn);
                    });
            })
            ->exists();
    }
}
