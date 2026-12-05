<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class StoreVehicleRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
public function authorize()
{
    return true; // Will add auth later
}

public function rules()
{
    return [
        'name' => 'required|string|max:255',
        'plate_number' => 'required|string|unique:vehicles,plate_number|max:255',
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
protected function prepareForValidation()
{
    // Sanitize text inputs to prevent XSS
    if ($this->has('notes')) {
        $this->merge([
            'notes' => strip_tags($this->notes),
        ]);
    }
    if ($this->has('name')) {
        $this->merge([
            'name' => strip_tags($this->name),
        ]);
    }
}

}
