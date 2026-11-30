<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('vehicles', function (Blueprint $table) {
    $table->id();
    $table->string('name'); // e.g., "Toyota Vios"
    $table->string('plate_number')->unique();
    $table->enum('status', ['available', 'maintenance', 'inactive'])->default('available');
    $table->text('notes')->nullable();
    $table->integer('odometer')->nullable();
    $table->timestamps();
    $table->softDeletes(); // For safe deletion
    });

    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('vehicles');
    }
};
