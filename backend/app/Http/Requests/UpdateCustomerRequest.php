<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class UpdateCustomerRequest extends FormRequest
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
        'contact_number' => 'required|string|max:255',
        'email' => 'nullable|email|max:255',
        'notes' => 'nullable|string',
    ];
}
}
