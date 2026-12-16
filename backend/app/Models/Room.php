<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Room extends Model
{
    protected $fillable = [
        'block',
        'room_number',
        'floor',
        'room_type',
        'capacity',
        'monthly_fee',
        'status',
        'amenities',
    ];

    protected $appends = [
        'occupied_count',
        'available_beds',
    ];

    protected function casts(): array
    {
        return [
            'floor' => 'integer',
            'capacity' => 'integer',
            'monthly_fee' => 'integer',
            'amenities' => 'array',
        ];
    }

    public function occupants(): HasMany
    {
        return $this->hasMany(User::class, 'room_id')->where('is_active', true);
    }

    public function getOccupiedCountAttribute(): int
    {
        if (array_key_exists('occupants_count', $this->attributes)) {
            return (int) $this->attributes['occupants_count'];
        }

        return $this->occupants()->count();
    }

    public function getAvailableBedsAttribute(): int
    {
        if (in_array($this->status, ['MAINTENANCE', 'NEEDS_CLEANING'], true)) {
            return 0;
        }

        return max(0, $this->capacity - $this->occupied_count);
    }
}
