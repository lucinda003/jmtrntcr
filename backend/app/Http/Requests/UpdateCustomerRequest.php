<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateCustomerRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        $customer = $this->route('customer');
        $user = $this->user();

        // Super admin can update any customer
        if ($user->role === 'super_admin') {
            return true;
        }

        // Admin can only update their own customers
        return $customer->user_id === $user->id;
    }

    /**
     * Get the validation rules that apply to the request.
     */
    public function rules(): array
    {
        $customerId = $this->route('customer')->id;

        return [
            'name' => 'required|string|max:255',
            'contact_number' => 'nullable|string|max:50',
            'email' => 'nullable|email|max:255|unique:customers,email,' . $customerId,
            'notes' => 'nullable|string|max:5000',
        ];
    }

    /**
     * Prepare the data for validation.
     */
    protected function prepareForValidation(): void
    {
        // Sanitize text inputs to prevent XSS
        $sanitized = [];

        if ($this->has('name')) {
            $sanitized['name'] = strip_tags($this->name);
        }

        if ($this->has('contact_number')) {
            $sanitized['contact_number'] = strip_tags($this->contact_number);
        }

        if ($this->has('email')) {
            $sanitized['email'] = strip_tags($this->email);
        }

        if ($this->has('notes')) {
            $sanitized['notes'] = strip_tags($this->notes);
        }

        if (!empty($sanitized)) {
            $this->merge($sanitized);
        }
    }
}
