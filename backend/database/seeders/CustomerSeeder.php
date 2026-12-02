<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Customer;

class CustomerSeeder extends Seeder
{
    public function run($user = null): void
    {
        $userId = $user ? $user->id : null;

        Customer::updateOrCreate(
            ['contact_number' => '0917-123-4567'],
            [
                'name' => 'Juan dela Cruz',
                'email' => 'juan@example.com',
                'notes' => 'Regular customer',
                'user_id' => $userId,
            ]
        );

        Customer::updateOrCreate(
            ['contact_number' => '0918-234-5678'],
            [
                'name' => 'Maria Santos',
                'email' => 'maria@example.com',
                'user_id' => $userId,
            ]
        );

        Customer::updateOrCreate(
            ['contact_number' => '0919-345-6789'],
            [
                'name' => 'Pedro Reyes',
                'notes' => 'Prefers automatic transmission',
                'user_id' => $userId,
            ]
        );

        Customer::updateOrCreate(
            ['contact_number' => '0920-456-7890'],
            [
                'name' => 'Ana Garcia',
                'email' => 'ana@example.com',
                'notes' => 'Corporate client',
                'user_id' => $userId,
            ]
        );

        Customer::updateOrCreate(
            ['contact_number' => '0921-567-8901'],
            [
                'name' => 'Jose Mendoza',
                'email' => 'jose@example.com',
                'user_id' => $userId,
            ]
        );

        Customer::updateOrCreate(
            ['contact_number' => '0922-678-9012'],
            [
                'name' => 'Rosa Fernandez',
                'email' => 'rosa@example.com',
                'notes' => 'VIP customer',
                'user_id' => $userId,
            ]
        );

        Customer::updateOrCreate(
            ['contact_number' => '0923-789-0123'],
            [
                'name' => 'Carlos Ramos',
                'notes' => 'Frequent weekend rentals',
                'user_id' => $userId,
            ]
        );
    }
}
