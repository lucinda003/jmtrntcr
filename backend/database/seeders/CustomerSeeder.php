<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Customer;

class CustomerSeeder extends Seeder
{
    public function run(): void
    {
        Customer::updateOrCreate(
            ['contact_number' => '0917-123-4567'],
            [
                'name' => 'Juan dela Cruz',
                'email' => 'juan@example.com',
                'notes' => 'Regular customer',
            ]
        );

        Customer::updateOrCreate(
            ['contact_number' => '0918-234-5678'],
            [
                'name' => 'Maria Santos',
                'email' => 'maria@example.com',
            ]
        );

        Customer::updateOrCreate(
            ['contact_number' => '0919-345-6789'],
            [
                'name' => 'Pedro Reyes',
                'notes' => 'Prefers automatic transmission',
            ]
        );

        Customer::updateOrCreate(
            ['contact_number' => '0920-456-7890'],
            [
                'name' => 'Ana Garcia',
                'email' => 'ana@example.com',
                'notes' => 'Corporate client',
            ]
        );

        Customer::updateOrCreate(
            ['contact_number' => '0921-567-8901'],
            [
                'name' => 'Jose Mendoza',
                'email' => 'jose@example.com',
            ]
        );
    }
}
