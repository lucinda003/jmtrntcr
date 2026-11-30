<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Model;

class Vehicle extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'user_id',
        'name',
        'plate_number',
        'status',
        'notes',
        'odometer',
    ];

    protected $casts = [
        'odometer' => 'integer',
    ];

    // Relationship with user
    public function user()
    {
        return $this->belongsTo(User::class);
    }

    // Relationship to bookings
    public function bookings()
    {
        return $this->hasMany(Booking::class);
    }
}
