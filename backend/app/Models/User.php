<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    protected $fillable = [
        'role_id',
        'name',
        'email',
        'student_id',
        'staff_id',
        'phone',
        'department',
        'room_id',
        'qr_attendance_secret',
        'qr_gate_secret',
        'is_active',
        'on_duty_date',
        'checked_in_at',
        'password',
    ];

    protected $hidden = [
        'password',
        'remember_token',
        'qr_attendance_secret',
        'qr_gate_secret',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'is_active' => 'boolean',
            'on_duty_date' => 'date:Y-m-d',
            'checked_in_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    public function role(): BelongsTo
    {
        return $this->belongsTo(Role::class);
    }

    public function room(): BelongsTo
    {
        return $this->belongsTo(Room::class);
    }

    public function attendanceEvents(): HasMany
    {
        return $this->hasMany(AttendanceEvent::class, 'student_user_id');
    }

    public function gateEvents(): HasMany
    {
        return $this->hasMany(GateEvent::class, 'student_user_id');
    }

    public function roomChangeRequests(): HasMany
    {
        return $this->hasMany(RoomChangeRequest::class, 'student_user_id');
    }

    public function serviceRequests(): HasMany
    {
        return $this->hasMany(ServiceRequest::class, 'student_user_id');
    }

    public function courtBookings(): HasMany
    {
        return $this->hasMany(CourtBooking::class, 'student_user_id');
    }

    public function equipmentRentals(): HasMany
    {
        return $this->hasMany(EquipmentRental::class, 'student_user_id');
    }

    public function hasRole(string ...$slugs): bool
    {
        $slug = $this->role?->slug;

        return $slug !== null && in_array($slug, $slugs, true);
    }

    public function attendanceQrPayload(): ?string
    {
        if (! $this->student_id || ! $this->qr_attendance_secret) {
            return null;
        }

        return sprintf('ATTENDANCE|%s|%s', $this->student_id, $this->qr_attendance_secret);
    }

    public function gateQrPayload(): ?string
    {
        if (! $this->student_id || ! $this->qr_gate_secret) {
            return null;
        }

        return sprintf('GATE|%s|%s', $this->student_id, $this->qr_gate_secret);
    }
}
