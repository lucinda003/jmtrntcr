<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\Vehicle;
use App\Models\Booking;
use Carbon\Carbon;

class UpdateVehicleStatuses extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'vehicles:update-statuses';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Automatically update vehicle statuses based on booking schedules';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $now = Carbon::now();
        $updatedCount = 0;

        $this->info("🚗 Checking vehicle statuses at {$now->toDateTimeString()}...");

        // Get all vehicles (exclude maintenance status - those are manually set)
        $vehicles = Vehicle::whereIn('status', ['available', 'rented', 'booked'])->get();

        foreach ($vehicles as $vehicle) {
            $newStatus = $this->determineVehicleStatus($vehicle, $now);
            
            if ($newStatus !== $vehicle->status) {
                $oldStatus = $vehicle->status;
                $vehicle->status = $newStatus;
                $vehicle->save();
                
                $updatedCount++;
                $this->line("  ✓ Vehicle #{$vehicle->id} ({$vehicle->brand} {$vehicle->model}): {$oldStatus} → {$newStatus}");
            }
        }

        if ($updatedCount > 0) {
            $this->info("✅ Updated {$updatedCount} vehicle(s)");
        } else {
            $this->comment("ℹ️  No status changes needed");
        }

        return Command::SUCCESS;
    }

    /**
     * Determine the correct status for a vehicle based on its bookings
     */
    private function determineVehicleStatus(Vehicle $vehicle, Carbon $now): string
    {
        // Check if there's an active rental (ongoing or should be ongoing)
        $activeBooking = Booking::where('vehicle_id', $vehicle->id)
            ->whereIn('status', ['ongoing', 'scheduled'])
            ->where('scheduled_pickup', '<=', $now)
            ->where('scheduled_return', '>', $now)
            ->orderBy('scheduled_pickup', 'desc')
            ->first();

        if ($activeBooking) {
            // Vehicle should be rented
            // Also update booking status to 'ongoing' if it was 'scheduled'
            if ($activeBooking->status === 'scheduled') {
                $activeBooking->status = 'ongoing';
                $activeBooking->save();
                $this->line("  → Booking #{$activeBooking->id} updated to 'ongoing'");
            }
            return 'rented';
        }

        // Check if there's a booking that just ended (auto-complete)
        $justEndedBooking = Booking::where('vehicle_id', $vehicle->id)
            ->where('status', 'ongoing')
            ->where('scheduled_return', '<=', $now)
            ->first();

        if ($justEndedBooking) {
            // Auto-complete the booking
            $justEndedBooking->status = 'completed';
            $justEndedBooking->save();
            $this->line("  → Booking #{$justEndedBooking->id} auto-completed");
        }

        // Check if there's a future scheduled booking
        $futureBooking = Booking::where('vehicle_id', $vehicle->id)
            ->where('status', 'scheduled')
            ->where('scheduled_pickup', '>', $now)
            ->orderBy('scheduled_pickup', 'asc')
            ->first();

        if ($futureBooking) {
            // Vehicle is booked for future rental
            return 'booked';
        }

        // No active or future booking, vehicle should be available
        return 'available';
    }
}
