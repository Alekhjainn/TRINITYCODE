<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Role extends Model
{
    public const ADMIN = 'admin';
    public const STUDENT = 'student';
    public const HOSTEL_MANAGER = 'hostel_manager';
    public const SPORTS_STAFF = 'sports_staff';

    protected $fillable = [
        'slug',
        'name',
        'description',
    ];

    public function users(): HasMany
    {
        return $this->hasMany(User::class);
    }
}
