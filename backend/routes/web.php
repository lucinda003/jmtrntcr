<?php

use Illuminate\Support\Facades\Route;
use App\Models\User;
use Illuminate\Support\Facades\Hash;

Route::get('/', function () {
    return view('welcome');
});

// Temporary route to create admin user
// DELETE THIS AFTER CREATING ADMIN!
Route::get('/create-admin-secret-123', function () {
    // Check if admin already exists
    $existing = User::where('email', 'gayagoyw@gmail.com')->first();
    
    if ($existing) {
        return response()->json([
            'message' => 'Admin user already exists!',
            'email' => $existing->email,
            'name' => $existing->name
        ]);
    }
    
    // Create admin user
    $user = User::create([
        'name' => 'Admin',
        'email' => 'gayagoyw@gmail.com',
        'password' => Hash::make('Admin123!@#'),
        'role' => 'super_admin',
        'is_active' => true
    ]);
    
    return response()->json([
        'success' => true,
        'message' => 'Admin user created!',
        'email' => $user->email,
        'password' => 'Admin123!@#',
        'note' => 'CHANGE THIS PASSWORD AFTER FIRST LOGIN!'
    ]);
});
