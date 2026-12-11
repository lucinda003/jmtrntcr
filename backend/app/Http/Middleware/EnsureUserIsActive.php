<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureUserIsActive
{
    /**
     * Handle an incoming request.
     *
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        if ($request->user() && !$request->user()->is_active) {
            // Log attempt to use disabled account
            \Log::warning('access attempt with disabled account', [
                'user_id' => $request->user()->id,
                'email' => $request->user()->email,
                'ip' => $request->ip(),
                'route' => $request->path(),
                'method' => $request->method(),
            ]);
            
            // Revoke current token
            $request->user()->currentAccessToken()->delete();
            
            return response()->json([
                'message' => 'Your account has been disabled. Please contact an administrator.'
            ], 403);
        }
        
        return $next($request);
    }
}
