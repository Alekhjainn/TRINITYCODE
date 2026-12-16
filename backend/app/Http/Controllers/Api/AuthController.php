<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Role;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    public function login(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $user = User::with(['role', 'room'])->where('email', $validated['email'])->first();

        if (! $user || ! Hash::check($validated['password'], $user->password)) {
            return response()->json([
                'message' => 'Invalid email or password. Verify credentials and try again.',
            ], 422);
        }

        if (! $user->is_active) {
            return response()->json([
                'message' => 'This account is inactive. Contact the campus administrator.',
            ], 403);
        }

        $token = $user->createToken('campus-ops-web')->plainTextToken;

        return response()->json([
            'token' => $token,
            'user' => $this->serializeUser($user),
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()?->currentAccessToken()?->delete();

        return response()->json([
            'message' => 'Signed out successfully.',
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        $user = $request->user()->load(['role', 'room']);

        return response()->json([
            'user' => $this->serializeUser($user),
        ]);
    }

    public function demoAccounts(): JsonResponse
    {
        $demoPassword = config('app.demo_seed_password');

        if (! app()->environment(['local', 'testing']) || empty($demoPassword)) {
            return response()->json([
                'enabled' => false,
                'accounts' => [],
            ]);
        }

        $demoEmails = [
            'admin@campusgrid.demo',
            'student@campusgrid.demo',
            'manager@campusgrid.demo',
            'sports@campusgrid.demo',
        ];

        $users = User::with('role')
            ->whereIn('email', $demoEmails)
            ->where('is_active', true)
            ->orderBy('role_id')
            ->get();

        return response()->json([
            'enabled' => true,
            'accounts' => $users->map(fn (User $u) => [
                'role' => $u->role?->slug,
                'role_name' => $u->role?->name,
                'name' => $u->name,
                'email' => $u->email,
                'password' => $demoPassword,
                'identifier' => $u->student_id ?? $u->staff_id,
            ])->values(),
        ]);
    }

    private function serializeUser(User $user): array
    {
        $payload = [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'role' => $user->role?->slug,
            'role_name' => $user->role?->name,
            'student_id' => $user->student_id,
            'staff_id' => $user->staff_id,
            'phone' => $user->phone,
            'department' => $user->department,
            'is_active' => $user->is_active,
            'is_on_duty_today' => $user->on_duty_date?->toDateString() === now()->toDateString(),
            'checked_in_at' => $user->checked_in_at?->toIso8601String(),
            'updated_at' => $user->updated_at?->toIso8601String(),
            'room' => $user->room ? [
                'id' => $user->room->id,
                'block' => $user->room->block,
                'room_number' => $user->room->room_number,
                'floor' => $user->room->floor,
                'room_type' => $user->room->room_type,
                'capacity' => $user->room->capacity,
                'occupied_count' => $user->room->occupied_count,
                'available_beds' => $user->room->available_beds,
                'status' => $user->room->status,
                'amenities' => $user->room->amenities,
            ] : null,
        ];

        if ($user->role?->slug === Role::STUDENT) {
            $payload['qr_passes'] = [
                'attendance' => $user->attendanceQrPayload(),
            ];
        }

        return $payload;
    }
}
