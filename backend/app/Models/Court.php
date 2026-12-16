<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Court extends Model
{
    protected $fillable = [
        'code',
        'name',
        'sport_type',
        'location',
        'open_time',
        'close_time',
        'slot_duration_minutes',
        'is_active',
        'maintenance_note',
    ];

    protected function casts(): array
    {
        return [
            'slot_duration_minutes' => 'integer',
            'is_active' => 'boolean',
        ];
    }

    public function bookings(): HasMany
    {
        return $this->hasMany(CourtBooking::class);
    }
}
