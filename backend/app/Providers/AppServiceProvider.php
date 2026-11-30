<?php

namespace App\Providers;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->configureRateLimiting();
    }

    /**
     * Configure the rate limiters for the application.
     */
    protected function configureRateLimiting(): void
    {
        // Global API rate limiting
        RateLimiter::for('api', function (Request $request) {
            return $request->user()
                ? Limit::perMinute(100)->by($request->user()->id)
                : Limit::perMinute(20)->by($request->ip());
        });

        // Strict rate limiting for login endpoint
        RateLimiter::for('login', function (Request $request) {
            return [
                // IP-based: 5 attempts per minute
                Limit::perMinute(5)->by($request->ip()),
                // Email-based: 10 attempts per minute (prevents distributed attacks)
                Limit::perMinute(10)->by($request->input('email') ?: 'anonymous'),
            ];
        });

        // Moderate rate limiting for resource creation
        RateLimiter::for('create', function (Request $request) {
            return $request->user()
                ? Limit::perMinute(30)->by($request->user()->id)
                : Limit::perMinute(10)->by($request->ip());
        });

        // Strict rate limiting for admin operations
        RateLimiter::for('admin', function (Request $request) {
            return $request->user()
                ? Limit::perMinute(30)->by($request->user()->id)
                : Limit::perMinute(5)->by($request->ip());
        });
    }
}
