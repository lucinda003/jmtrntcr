<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateVehicleRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        $vehicle = $this->route('vehicle');
        $user = $this->user();

        // Super admin can update any vehicle
        if ($user->role === 'super_admin') {
            return true;
        }

        // Admin can only update their own vehicles
        return $vehicle->user_id === $user->id;
    }

    /**
     * Get the validation rules that apply to the request.
     */
    public function rules(): array
    {
        $vehicleId = $this->route('vehicle')->id;

        return [
            'name' => 'required|string|max:255',
            'plate_number' => 'required|string|max:255|unique:vehicles,plate_number,' . $vehicleId,
            'status' => 'required|in:available,rented,maintenance,inactive',
            'notes' => 'nullable|string|max:5000',
            'odometer' => 'nullable|integer|min:0',
        ];
    }

    public function messages()
    {
        return [
            'status.in' => 'Status must be one of: available, rented, maintenance, or inactive. Note: available/rented are automatically managed by bookings.',
        ];
    }

    /**
     * Prepare the data for validation.
     */
    protected function prepareForValidation(): void
    {
        // Sanitize text inputs to prevent XSS
        $sanitized = [];

        if ($this->has('notes')) {
            $sanitized['notes'] = strip_tags($this->notes);
        }

        if ($this->has('name')) {
            $sanitized['name'] = strip_tags($this->name);
        }

        if ($this->has('plate_number')) {
            $sanitized['plate_number'] = strip_tags($this->plate_number);
        }

        if (!empty($sanitized)) {
            $this->merge($sanitized);
        }
    }
}
