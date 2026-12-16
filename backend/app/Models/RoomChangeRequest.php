<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class RoomChangeRequest extends Model
{
    protected $fillable = [
        'request_code',
        'student_user_id',
        'current_room_id',
        'requested_room_id',
        'preferred_room_type',
        'reason',
        'status',
        'reviewed_by_user_id',
        'review_notes',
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

    public function currentRoom(): BelongsTo
    {
        return $this->belongsTo(Room::class, 'current_room_id');
    }

    public function requestedRoom(): BelongsTo
    {
        return $this->belongsTo(Room::class, 'requested_room_id');
    }

    public function reviewedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by_user_id');
    }
}
