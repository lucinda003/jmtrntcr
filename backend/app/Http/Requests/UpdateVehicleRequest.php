<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class UpdateVehicleRequest extends FormRequest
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
        'plate_number' => 'required|string|unique:vehicles,plate_number,'.$this->vehicle->id.'|max:255',
        'status' => 'required|in:available,maintenance,inactive',
        'notes' => 'nullable|string',
        'odometer' => 'nullable|integer|min:0',
    ];
}

}
