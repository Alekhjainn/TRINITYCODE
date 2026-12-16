<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ServiceRequest extends Model
{
    protected $fillable = [
        'request_code',
        'student_user_id',
        'room_id',
        'category',
        'title',
        'details',
        'preferred_slot',
        'priority',
        'status',
        'assigned_to_user_id',
        'staff_notes',
        'status_history',
    ];

    protected function casts(): array
    {
        return [
            'status_history' => 'array',
        ];
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(User::class, 'student_user_id');
    }

    public function room(): BelongsTo
    {
        return $this->belongsTo(Room::class);
    }

    public function assignedTo(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_to_user_id');
    }
}
