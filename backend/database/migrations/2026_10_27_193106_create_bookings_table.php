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
        Schema::create('bookings', function (Blueprint $table) {
    $table->id();
    $table->foreignId('customer_id')->constrained()->onDelete('restrict');
    $table->foreignId('vehicle_id')->constrained()->onDelete('restrict');
    $table->string('destination');
    $table->dateTime('scheduled_pickup');
    $table->dateTime('scheduled_return');
    $table->decimal('rental_fee', 10, 2);
    $table->decimal('discount', 10, 2)->default(0);
    $table->decimal('additional_charges', 10, 2)->default(0);
    $table->enum('status', ['scheduled', 'ongoing', 'completed', 'cancelled'])->default('scheduled');
    $table->text('notes')->nullable();
    $table->timestamps();
    $table->softDeletes();

    // Indexes for querying
    $table->index('scheduled_pickup');
    $table->index('scheduled_return');
    $table->index('status');
});

    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('bookings');
    }
};
