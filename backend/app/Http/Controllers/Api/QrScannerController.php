<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AttendanceEvent;
use App\Models\Role;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class QrScannerController extends Controller
{
    public function scan(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'qr_payload' => ['required', 'string', 'max:200'],
        ]);

        $parts = explode('|', trim($validated['qr_payload']));

        if (count($parts) !== 3 || $parts[0] !== 'ATTENDANCE') {
            return response()->json([
                'success' => false,
                'message' => 'Invalid Attendance QR token. Present a valid student Attendance QR pass.',
            ], 422);
        }

        [, $studentId, $secret] = $parts;

        $student = User::with(['role', 'room'])
            ->where('student_id', $studentId)
            ->whereHas('role', fn ($q) => $q->where('slug', Role::STUDENT))
            ->first();

        if (! $student || ! $student->is_active) {
            return response()->json([
                'success' => false,
                'message' => 'No active student record matched the scanned Attendance QR.',
            ], 404);
        }

        if (! $student->qr_attendance_secret || ! hash_equals($student->qr_attendance_secret, $secret)) {
            return response()->json([
                'success' => false,
                'message' => 'Attendance QR verification failed for this student.',
            ], 403);
        }

        $existingToday = AttendanceEvent::with(['student.room', 'recordedBy:id,name,staff_id'])
            ->where('student_user_id', $student->id)
            ->whereDate('recorded_at', now()->toDateString())
            ->first();

        if ($existingToday) {
            return response()->json([
                'success' => true,
                'already_marked' => true,
                'event_type' => 'ATTENDANCE',
                'message' => "{$student->name} ({$student->student_id}) is already marked present today.",
                'event' => $existingToday,
            ]);
        }

        $staff = $request->user();
        $now = now();

        $event = AttendanceEvent::create([
            'event_code' => 'ATT-' . $now->format('Y') . '-' . strtoupper(Str::random(5)),
            'student_user_id' => $student->id,
            'recorded_by_user_id' => $staff->id,
            'scanner_label' => 'Attendance QR',
            'status' => 'PRESENT',
            'token_type' => 'ATTENDANCE',
            'notes' => 'Verified via Attendance QR',
            'recorded_at' => $now,
        ])->load(['student.room', 'recordedBy:id,name,staff_id']);

        return response()->json([
            'success' => true,
            'already_marked' => false,
            'event_type' => 'ATTENDANCE',
            'message' => "Marked present: {$student->name} ({$student->student_id}).",
            'event' => $event,
        ], 201);
    }

    public function summary(Request $request): JsonResponse
    {
        $today = now()->toDateString();

        $students = User::with('room:id,block,room_number,room_type')
            ->where('is_active', true)
            ->whereHas('role', fn ($q) => $q->where('slug', Role::STUDENT))
            ->orderBy('student_id')
            ->get(['id', 'name', 'student_id', 'email', 'department', 'room_id']);

        $todayEvents = AttendanceEvent::whereDate('recorded_at', $today)
            ->get()
            ->keyBy('student_user_id');

        $towers = ['T1', 'T2', 'T3', 'T4', 'T5'];
        $towerStats = [];
        foreach ($towers as $t) {
            $towerStats[$t] = [
                'tower' => $t,
                'total_students' => 0,
                'present_today' => 0,
                'absent_today' => 0,
            ];
        }

        $rows = [];
        $presentCount = 0;

        foreach ($students as $student) {
            $event = $todayEvents->get($student->id);
            $isPresent = $event !== null;
            if ($isPresent) {
                $presentCount++;
            }

            $tower = $student->room?->block ?? 'Unassigned';
            if (isset($towerStats[$tower])) {
                $towerStats[$tower]['total_students']++;
                if ($isPresent) {
                    $towerStats[$tower]['present_today']++;
                } else {
                    $towerStats[$tower]['absent_today']++;
                }
            }

            $rows[] = [
                'id' => $student->id,
                'name' => $student->name,
                'student_id' => $student->student_id,
                'department' => $student->department,
                'tower' => $tower,
                'room_number' => $student->room?->room_number ?? 'Unassigned',
                'room_type' => $student->room?->room_type,
                'present_today' => $isPresent,
                'event_code' => $event?->event_code,
                'recorded_at' => $event?->recorded_at?->toIso8601String(),
            ];
        }

        if ($towerFilter = $request->query('tower')) {
            $rows = array_values(array_filter(
                $rows,
                fn (array $r) => strtoupper($r['tower']) === strtoupper($towerFilter)
            ));
        }

        if ($presenceFilter = strtoupper((string) $request->query('presence', ''))) {
            if ($presenceFilter === 'PRESENT') {
                $rows = array_values(array_filter($rows, fn (array $r) => $r['present_today']));
            } elseif ($presenceFilter === 'ABSENT') {
                $rows = array_values(array_filter($rows, fn (array $r) => ! $r['present_today']));
            }
        }

        if ($search = strtolower(trim((string) $request->query('q', '')))) {
            $rows = array_values(array_filter($rows, function (array $r) use ($search) {
                return str_contains(strtolower($r['name']), $search)
                    || str_contains(strtolower((string) $r['student_id']), $search)
                    || str_contains(strtolower((string) $r['room_number']), $search);
            }));
        }

        $totalFiltered = count($rows);
        $perPage = min(100, max(10, (int) $request->query('per_page', 30)));
        $page = max(1, (int) $request->query('page', 1));
        $lastPage = max(1, (int) ceil($totalFiltered / $perPage));
        $page = min($page, $lastPage);
        $pagedRows = array_slice($rows, ($page - 1) * $perPage, $perPage);

        $totalStudents = $students->count();

        return response()->json([
            'date' => $today,
            'counts' => [
                'total_students' => $totalStudents,
                'present_today' => $presentCount,
                'absent_today' => max(0, $totalStudents - $presentCount),
            ],
            'tower_attendance' => array_values($towerStats),
            'students' => $pagedRows,
            'pagination' => [
                'current_page' => $page,
                'last_page' => $lastPage,
                'per_page' => $perPage,
                'total' => $totalFiltered,
            ],
            'updated_at' => now()->toIso8601String(),
        ]);
    }

    public function attendanceLogs(Request $request): JsonResponse
    {
        $query = AttendanceEvent::with([
            'student:id,name,student_id,room_id',
            'student.room:id,block,room_number',
            'recordedBy:id,name,staff_id',
        ])->latest('recorded_at');

        if ($q = trim((string) $request->query('q', ''))) {
            $query->whereHas('student', function ($sq) use ($q) {
                $sq->where('name', 'like', "%{$q}%")->orWhere('student_id', 'like', "%{$q}%");
            })->orWhere('event_code', 'like', "%{$q}%");
        }

        return response()->json([
            'events' => $query->limit(100)->get(),
            'updated_at' => now()->toIso8601String(),
        ]);
    }
}
