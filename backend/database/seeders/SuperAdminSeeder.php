<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class SuperAdminSeeder extends Seeder
{
    public function run(): void
    {
        // WARNING: Only run this seeder in development/local environments
        // For production, create admin users manually with secure passwords
        
        if (app()->environment('production')) {
            $this->command->warn('⚠️  Skipping default admin creation in production environment.');
            $this->command->warn('Create admin users manually using: php artisan tinker');
            return;
        }

        // Development/Local only - Use strong passwords from .env
        User::firstOrCreate(
            ['email' => env('SUPER_ADMIN_EMAIL', 'superadmin@jmt.com')],
            [
                'name' => 'Super Admin',
                'password' => Hash::make(env('SUPER_ADMIN_PASSWORD', 'ChangeThisPassword123!')),
                'role' => 'super_admin',
                'is_active' => true,
            ]
        );

        User::firstOrCreate(
            ['email' => env('ADMIN_EMAIL', 'admin@jmt.com')],
            [
                'name' => 'Admin User',
                'password' => Hash::make(env('ADMIN_PASSWORD', 'ChangeThisPassword123!')),
                'role' => 'admin',
                'is_active' => true,
            ]
        );
        
        $this->command->info('✅ Development admin users created.');
        $this->command->warn('⚠️  Remember to change these passwords before deploying to production!');
    }
}
