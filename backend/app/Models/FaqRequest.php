<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class FaqRequest extends Model
{
    protected $fillable = [
        'request_code',
        'user_id',
        'requester_name',
        'requester_email',
        'portal_role',
        'category',
        'question',
        'status',
        'admin_answer',
        'answered_by_user_id',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function answeredBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'answered_by_user_id');
    }
}
