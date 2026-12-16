<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AttendanceEvent;
use App\Models\Court;
use App\Models\CourtBooking;
use App\Models\EquipmentRental;
use App\Models\FaqRequest;
use App\Models\Role;
use App\Models\Room;
use App\Models\RoomChangeRequest;
use App\Models\ServiceRequest;
use App\Models\SportsEquipment;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class AdminController extends Controller
{
    public function overview(): JsonResponse
    {
        $today = now()->toDateString();

        // Hostel Managers present today vs total
        $totalManagers = User::where('is_active', true)
            ->whereHas('role', fn ($q) => $q->where('slug', Role::HOSTEL_MANAGER))
            ->count();

        $presentManagers = User::where('is_active', true)
            ->whereDate('on_duty_date', $today)
            ->whereHas('role', fn ($q) => $q->where('slug', Role::HOSTEL_MANAGER))
            ->count();

        // Students present in each tower (T1..T5)
        $students = User::with('room:id,block')
            ->where('is_active', true)
            ->whereHas('role', fn ($q) => $q->where('slug', Role::STUDENT))
            ->get(['id', 'room_id']);

        $presentIds = AttendanceEvent::whereDate('recorded_at', $today)
            ->pluck('student_user_id')
            ->flip();

        $towers = ['T1', 'T2', 'T3', 'T4', 'T5'];
        $towerAttendance = [];
        foreach ($towers as $t) {
            $towerAttendance[$t] = [
                'tower' => $t,
                'total_students' => 0,
                'present_today' => 0,
                'absent_today' => 0,
            ];
        }

        foreach ($students as $student) {
            $tower = $student->room?->block;
            if (! $tower || ! isset($towerAttendance[$tower])) {
                continue;
            }
            $towerAttendance[$tower]['total_students']++;
            if ($presentIds->has($student->id)) {
                $towerAttendance[$tower]['present_today']++;
            } else {
                $towerAttendance[$tower]['absent_today']++;
            }
        }

        // Accurate room stats across all 2,500 rooms
        $occupancyByRoom = DB::table('users')
            ->select('room_id', DB::raw('COUNT(*) as occ'))
            ->where('is_active', true)
            ->whereNotNull('room_id')
            ->groupBy('room_id')
            ->pluck('occ', 'room_id');

        $allRooms = DB::table('rooms')->select('id', 'room_type', 'capacity', 'status')->get();
        $totalBeds = 0;
        $occupiedBeds = 0;
        $vacantBeds = 0;
        $needsCleaning = 0;
        $maintenance = 0;
        $acRooms = 0;
        $acVacant = 0;
        $nonAcRooms = 0;
        $nonAcVacant = 0;

        foreach ($allRooms as $r) {
            $occ = (int) ($occupancyByRoom[$r->id] ?? 0);
            $isAvail = $r->status === 'AVAILABLE';
            $vac = $isAvail ? max(0, (int) $r->capacity - $occ) : 0;

            $occupiedBeds += $occ;
            $vacantBeds += $vac;
            if ($isAvail) {
                $totalBeds += (int) $r->capacity;
            }
            if ($r->status === 'NEEDS_CLEANING') {
                $needsCleaning++;
            }
            if ($r->status === 'MAINTENANCE') {
                $maintenance++;
            }
            if ($r->room_type === 'AC') {
                $acRooms++;
                $acVacant += $vac;
            } else {
                $nonAcRooms++;
                $nonAcVacant += $vac;
            }
        }

        return response()->json([
            'generated_at' => now()->toIso8601String(),
            'hostel_managers' => [
                'total' => $totalManagers,
                'present_today' => $presentManagers,
            ],
            'tower_attendance' => array_values($towerAttendance),
            'students_attendance' => [
                'total_students' => $students->count(),
                'present_today' => $presentIds->count(),
                'absent_today' => max(0, $students->count() - $presentIds->count()),
            ],
            'rooms' => [
                'total_rooms' => $allRooms->count(),
                'total_beds' => $totalBeds,
                'occupied_beds' => $occupiedBeds,
                'vacant_beds' => $vacantBeds,
                'needs_cleaning' => $needsCleaning,
                'maintenance_rooms' => $maintenance,
                'ac' => ['rooms' => $acRooms, 'vacant' => $acVacant],
                'non_ac' => ['rooms' => $nonAcRooms, 'vacant' => $nonAcVacant],
            ],
            'room_changes' => [
                'pending' => RoomChangeRequest::where('status', 'PENDING')->count(),
                'under_review' => RoomChangeRequest::where('status', 'UNDER_REVIEW')->count(),
                'approved' => RoomChangeRequest::where('status', 'APPROVED')->count(),
                'rejected' => RoomChangeRequest::where('status', 'REJECTED')->count(),
                'total' => RoomChangeRequest::count(),
            ],
            'faq_requests' => [
                'open' => FaqRequest::where('status', 'OPEN')->count(),
                'answered' => FaqRequest::where('status', 'ANSWERED')->count(),
                'published' => FaqRequest::where('status', 'PUBLISHED')->count(),
                'total' => FaqRequest::count(),
            ],
            'services' => [
                'open' => ServiceRequest::where('status', 'OPEN')->count(),
                'in_progress' => ServiceRequest::whereIn('status', ['ASSIGNED', 'IN_PROGRESS'])->count(),
                'completed' => ServiceRequest::where('status', 'COMPLETED')->count(),
                'total' => ServiceRequest::count(),
            ],
            'sports' => [
                'active_courts' => Court::where('is_active', true)->count(),
                'total_courts' => Court::count(),
                'pending_bookings' => CourtBooking::where('status', 'PENDING')->count(),
                'approved_bookings' => CourtBooking::where('status', 'APPROVED')->count(),
                'equipment_items' => SportsEquipment::count(),
                'active_rentals' => EquipmentRental::whereIn('status', ['PENDING', 'APPROVED', 'ISSUED'])->count(),
            ],
            'users_by_role' => Role::withCount('users')->get(['id', 'slug', 'name']),
        ]);
    }

    public function toggleManagerDuty(Request $request): JsonResponse
    {
        $user = $request->user();
        $today = now()->toDateString();
        $currentlyPresent = $user->on_duty_date?->toDateString() === $today;

        if ($currentlyPresent) {
            $user->on_duty_date = null;
            $user->checked_in_at = null;
        } else {
            $user->on_duty_date = $today;
            $user->checked_in_at = now();
        }
        $user->save();

        return response()->json([
            'is_on_duty_today' => ! $currentlyPresent,
            'message' => ! $currentlyPresent
                ? 'Checked in on duty for today.'
                : 'Checked out from duty for today.',
        ]);
    }

    public function roles(): JsonResponse
    {
        return response()->json([
            'roles' => Role::orderBy('id')->get(),
        ]);
    }

    public function users(Request $request): JsonResponse
    {
        $query = User::with(['role', 'room'])->orderBy('id');

        if ($role = $request->query('role')) {
            $query->whereHas('role', fn ($q) => $q->where('slug', $role));
        }

        if ($search = trim((string) $request->query('q', ''))) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhere('student_id', 'like', "%{$search}%")
                    ->orWhere('staff_id', 'like', "%{$search}%");
            });
        }

        return response()->json([
            'users' => $query->get(),
            'updated_at' => now()->toIso8601String(),
        ]);
    }

    public function storeUser(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:160', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8'],
            'role_slug' => ['required', 'exists:roles,slug'],
            'student_id' => ['nullable', 'string', 'max:40', 'unique:users,student_id'],
            'staff_id' => ['nullable', 'string', 'max:40', 'unique:users,staff_id'],
            'phone' => ['nullable', 'string', 'max:30'],
            'department' => ['nullable', 'string', 'max:80'],
            'room_id' => ['nullable', 'exists:rooms,id'],
            'is_active' => ['boolean'],
        ]);

        $role = Role::where('slug', $validated['role_slug'])->firstOrFail();

        if ($role->slug === Role::STUDENT && empty($validated['student_id'])) {
            return response()->json([
                'message' => 'A unique student ID is required for student accounts.',
                'errors' => ['student_id' => ['Student ID is required for the student role.']],
            ], 422);
        }

        if (! empty($validated['room_id'])) {
            $room = Room::withCount('occupants')->findOrFail($validated['room_id']);
            if ($room->available_beds <= 0) {
                return response()->json([
                    'message' => "Room {$room->room_number} has no vacant beds available.",
                    'errors' => ['room_id' => ['Selected room is full or unavailable.']],
                ], 422);
            }
        }

        $user = User::create([
            'role_id' => $role->id,
            'name' => $validated['name'],
            'email' => $validated['email'],
            'password' => Hash::make($validated['password']),
            'student_id' => $validated['student_id'] ?? null,
            'staff_id' => $validated['staff_id'] ?? null,
            'phone' => $validated['phone'] ?? null,
            'department' => $validated['department'] ?? null,
            'room_id' => $validated['room_id'] ?? null,
            'qr_attendance_secret' => $role->slug === Role::STUDENT ? Str::random(24) : null,
            'is_active' => $validated['is_active'] ?? true,
        ]);

        return response()->json([
            'message' => 'User account created.',
            'user' => $user->load(['role', 'room']),
        ], 201);
    }

    public function updateUser(Request $request, User $user): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['sometimes', 'string', 'max:120'],
            'role_slug' => ['sometimes', 'exists:roles,slug'],
            'phone' => ['nullable', 'string', 'max:30'],
            'department' => ['nullable', 'string', 'max:80'],
            'room_id' => ['nullable', 'exists:rooms,id'],
            'is_active' => ['sometimes', 'boolean'],
            'student_id' => ['nullable', 'string', 'max:40', Rule::unique('users', 'student_id')->ignore($user->id)],
            'staff_id' => ['nullable', 'string', 'max:40', Rule::unique('users', 'staff_id')->ignore($user->id)],
        ]);

        if (isset($validated['role_slug'])) {
            $role = Role::where('slug', $validated['role_slug'])->firstOrFail();
            $user->role_id = $role->id;

            if ($role->slug === Role::STUDENT) {
                $user->qr_attendance_secret ??= Str::random(24);
            }
        }

        if (array_key_exists('room_id', $validated) && $validated['room_id'] !== $user->room_id) {
            if ($validated['room_id'] !== null) {
                $room = Room::withCount('occupants')->findOrFail($validated['room_id']);
                if ($room->available_beds <= 0) {
                    return response()->json([
                        'message' => "Room {$room->room_number} has no vacant beds available.",
                        'errors' => ['room_id' => ['Selected room has no vacancy.']],
                    ], 422);
                }
            }
            $user->room_id = $validated['room_id'];
        }

        foreach (['name', 'phone', 'department', 'is_active', 'student_id', 'staff_id'] as $field) {
            if (array_key_exists($field, $validated)) {
                $user->{$field} = $validated[$field];
            }
        }

        $user->save();

        return response()->json([
            'message' => 'User account updated.',
            'user' => $user->fresh(['role', 'room']),
        ]);
    }
}
