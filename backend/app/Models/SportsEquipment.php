<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class SportsEquipment extends Model
{
    protected $table = 'sports_equipment';

    protected $fillable = [
        'code',
        'name',
        'sport_type',
        'total_quantity',
        'available_quantity',
        'condition_status',
    ];

    protected function casts(): array
    {
        return [
            'total_quantity' => 'integer',
            'available_quantity' => 'integer',
        ];
    }

    public function rentals(): HasMany
    {
        return $this->hasMany(EquipmentRental::class, 'equipment_id');
    }
}
