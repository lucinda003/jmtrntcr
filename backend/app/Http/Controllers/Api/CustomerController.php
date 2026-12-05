<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Customer;
use App\Http\Requests\StoreCustomerRequest;
use App\Http\Requests\UpdateCustomerRequest;
use Illuminate\Http\Request;

class CustomerController extends Controller
{
    public function index(Request $request)
    {
        $query = Customer::query();
        
        // Super admin sees all, regular admin sees only their own
        if (!$request->user()->isSuperAdmin()) {
            $query->where('user_id', $request->user()->id);
        }
        
        // Add pagination (15 items per page)
        $customers = $query->paginate(15);
        return response()->json($customers);
    }

    public function findByContact(Request $request)
    {
        $request->validate([
            'name' => 'required|string',
            'contact_number' => 'nullable|string',
        ]);
        
        $query = Customer::where('name', $request->name);
        
        // Super admin sees all, regular admin sees only their own
        if (!$request->user()->isSuperAdmin()) {
            $query->where('user_id', $request->user()->id);
        }
        
        // If contact provided, also match contact
        if ($request->contact_number) {
            $query->where('contact_number', $request->contact_number);
        }
        
        $customer = $query->first();
        
        return response()->json($customer);
    }

    public function store(StoreCustomerRequest $request)
    {
        $data = $request->validated();
        $data['user_id'] = $request->user()->id;
        
        $customer = Customer::create($data);
        return response()->json($customer, 201);
    }

    public function show(Request $request, Customer $customer)
    {
        // Check if user owns this customer or is super admin
        if (!$request->user()->isSuperAdmin() && $customer->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }
        
        return response()->json($customer);
    }

    public function update(UpdateCustomerRequest $request, Customer $customer)
    {
        // Check if user owns this customer or is super admin
        if (!$request->user()->isSuperAdmin() && $customer->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }
        
        $customer->update($request->validated());
        return response()->json($customer);
    }

    public function destroy(Request $request, Customer $customer)
    {
        // Check if user owns this customer or is super admin
        if (!$request->user()->isSuperAdmin() && $customer->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }
        
        $customer->delete();
        return response()->json(null, 204);
    }
}
