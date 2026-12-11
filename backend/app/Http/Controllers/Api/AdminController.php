<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class AdminController extends Controller
{
    public function index(Request $request)
    {
        // Only super admin can list all users
        if (!$request->user()->isSuperAdmin()) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $users = User::orderBy('created_at', 'desc')->get();
        return response()->json($users);
    }

    public function store(Request $request)
    {
        // Only super admin can create users
        if (!$request->user()->isSuperAdmin()) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users',
            'password' => 'required|string|min:8',
            'role' => 'required|in:super_admin,admin',
        ]);

        $user = User::create([
            'name' => $request->name,
            'email' => $request->email,
            'password' => Hash::make($request->password),
            'role' => $request->role,
            'is_active' => true,
        ]);

        return response()->json($user, 201);
    }

    public function update(Request $request, User $user)
    {
        // Only super admin can update users
        if (!$request->user()->isSuperAdmin()) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $request->validate([
            'name' => 'sometimes|string|max:255',
            'email' => 'sometimes|string|email|max:255|unique:users,email,' . $user->id,
            'password' => 'sometimes|string|min:8',
            'role' => 'sometimes|in:super_admin,admin',
            'is_active' => 'sometimes|boolean',
        ]);

        $data = $request->only(['name', 'email', 'role', 'is_active']);
        
        if ($request->has('password')) {
            $data['password'] = Hash::make($request->password);
        }

        // Check if user is being disabled or role is being changed
        $shouldRevokeTokens = false;
        $reason = '';
        
        if ($request->has('is_active') && $request->is_active === false && $user->is_active === true) {
            $shouldRevokeTokens = true;
            $reason = 'account disabled';
        }
        
        if ($request->has('role') && $request->role !== $user->role) {
            $shouldRevokeTokens = true;
            $reason = $reason ? $reason . ' and role changed' : 'role changed';
        }
        
        // Revoke all tokens if needed
        if ($shouldRevokeTokens) {
            $user->tokens()->delete();
            
            \Log::warning('User tokens revoked', [
                'target_user_id' => $user->id,
                'target_email' => $user->email,
                'reason' => $reason,
                'admin_id' => $request->user()->id,
                'admin_email' => $request->user()->email,
            ]);
        }

        $user->update($data);

        return response()->json($user);
    }

    public function destroy(Request $request, User $user)
    {
        // Only super admin can delete users
        if (!$request->user()->isSuperAdmin()) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        // Prevent deleting yourself
        if ($request->user()->id === $user->id) {
            return response()->json(['message' => 'Cannot delete your own account'], 400);
        }

        $user->delete();

        return response()->json(['message' => 'User deleted successfully']);
    }

    public function toggleStatus(Request $request, User $user)
    {
        // Only super admin can toggle status
        if (!$request->user()->isSuperAdmin()) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        // Prevent disabling yourself
        if ($request->user()->id === $user->id) {
            return response()->json(['message' => 'Cannot disable your own account'], 400);
        }

        $newStatus = !$user->is_active;
        
        // If disabling user, revoke all their tokens
        if ($newStatus === false) {
            $user->tokens()->delete();
            
            \Log::warning('User account disabled and tokens revoked', [
                'target_user_id' => $user->id,
                'target_email' => $user->email,
                'admin_id' => $request->user()->id,
                'admin_email' => $request->user()->email,
            ]);
        }

        $user->update(['is_active' => $newStatus]);

        return response()->json($user);
    }
}
