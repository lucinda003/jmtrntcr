<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Casts\Attribute;

class Booking extends Model
{
    use HasFactory, SoftDeletes;

    // Status constants for consistency
    const STATUS_SCHEDULED = 'scheduled';
    const STATUS_ONGOING = 'ongoing';
    const STATUS_COMPLETED = 'completed';
    const STATUS_CANCELLED = 'cancelled';

    protected $fillable = [
        'user_id',
        'customer_id',
        'vehicle_id',
        'destination',
        'scheduled_pickup',
        'scheduled_return',
        'rental_fee',
        'commission',
        'reservation_fee',
        'carwash_fee',
        'discount',
        'additional_charges',
        'status',
        'notes',
    ];

    protected $casts = [
        'scheduled_pickup' => 'datetime',
        'scheduled_return' => 'datetime',
        'rental_fee' => 'decimal:2',
        'commission' => 'decimal:2',
        'reservation_fee' => 'decimal:2',
        'carwash_fee' => 'decimal:2',
        'discount' => 'decimal:2',
        'additional_charges' => 'decimal:2',
    ];

    protected $appends = ['total_amount', 'actual_income'];

    // Relationships
    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function customer()
    {
        return $this->belongsTo(Customer::class);
    }

    public function vehicle()
    {
        return $this->belongsTo(Vehicle::class);
    }

    public function getTotalAmountAttribute()
    {
        return $this->rental_fee;
    }

    public function getActualIncomeAttribute()
    {
        // If commission is set, it's consignee income (return commission)
        // Otherwise, it's owned vehicle (return full rental_fee)
        return $this->commission ?? $this->rental_fee;
    }

    // Scope for filtering active bookings
    public function scopeActive($query)
    {
        return $query->whereIn('status', [self::STATUS_SCHEDULED, self::STATUS_ONGOING]);
    }

    // Scope for filtering by date range
    public function scopeDateRange($query, $start, $end)
    {
        return $query->where(function($q) use ($start, $end) {
            $q->whereBetween('scheduled_pickup', [$start, $end])
              ->orWhereBetween('scheduled_return', [$start, $end])
              ->orWhere(function($q2) use ($start, $end) {
                  $q2->where('scheduled_pickup', '<=', $start)
                     ->where('scheduled_return', '>=', $end);
              });
        });
    }
}
