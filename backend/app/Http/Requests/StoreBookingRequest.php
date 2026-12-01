<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use App\Models\Booking;

class StoreBookingRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'customer_id' => 'required|exists:customers,id',
            'vehicle_id' => 'required|exists:vehicles,id',
            'destination' => 'required|string|max:255',
            'scheduled_pickup' => 'required|date',
            'scheduled_return' => 'required|date|after:scheduled_pickup',
            'rental_fee' => 'required|numeric|min:0',
            'reservation_fee' => 'nullable|numeric|min:0',
            'carwash_fee' => 'nullable|numeric|min:0',
            'discount' => 'nullable|numeric|min:0',
            'additional_charges' => 'nullable|numeric|min:0',
            'status' => 'nullable|in:scheduled,ongoing,completed,cancelled',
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
            if ($this->vehicleIsUnavailable()) {
                $validator->errors()->add('vehicle_id', 'Vehicle is not available for the selected dates.');
            }
        });
    }

    protected function vehicleIsUnavailable()
    {
        return Booking::where('vehicle_id', $this->vehicle_id)
            ->active()
            ->where(function($query) {
                $query->whereBetween('scheduled_pickup', [$this->scheduled_pickup, $this->scheduled_return])
                    ->orWhereBetween('scheduled_return', [$this->scheduled_pickup, $this->scheduled_return])
                    ->orWhere(function($q) {
                        $q->where('scheduled_pickup', '<=', $this->scheduled_pickup)
                          ->where('scheduled_return', '>=', $this->scheduled_return);
                    });
            })
            ->exists();
    }
}
