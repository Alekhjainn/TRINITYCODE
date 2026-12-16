<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AttendanceEvent;
use App\Models\CourtBooking;
use App\Models\EquipmentRental;
use App\Models\RoomChangeRequest;
use App\Models\ServiceRequest;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class StudentController extends Controller
{
    public function overview(Request $request): JsonResponse
    {
        $student = $request->user()->load(['role', 'room']);

        $roommates = [];
        if ($student->room_id) {
            $roommates = User::where('room_id', $student->room_id)
                ->where('id', '!=', $student->id)
                ->where('is_active', true)
                ->get(['id', 'name', 'student_id', 'department']);
        }

        $presentToday = AttendanceEvent::where('student_user_id', $student->id)
            ->whereDate('recorded_at', now()->toDateString())
            ->exists();

        return response()->json([
            'generated_at' => now()->toIso8601String(),
            'profile' => [
                'id' => $student->id,
                'name' => $student->name,
                'email' => $student->email,
                'student_id' => $student->student_id,
                'department' => $student->department,
                'phone' => $student->phone,
                'present_today' => $presentToday,
                'updated_at' => $student->updated_at?->toIso8601String(),
            ],
            'room' => $student->room,
            'roommates' => $roommates,
            'qr_passes' => [
                'attendance' => [
                    'type' => 'ATTENDANCE',
                    'label' => 'Personal Attendance QR Pass',
                    'payload' => $student->attendanceQrPayload(),
                ],
            ],
            'attendance_events' => AttendanceEvent::with('recordedBy:id,name,staff_id')
                ->where('student_user_id', $student->id)
                ->latest('recorded_at')
                ->limit(10)
                ->get(),
            'room_change_requests' => RoomChangeRequest::with([
                'currentRoom:id,block,room_number,room_type',
                'requestedRoom:id,block,room_number,room_type',
                'reviewedBy:id,name,staff_id',
            ])
                ->where('student_user_id', $student->id)
                ->latest()
                ->get(),
            'counts' => [
                'active_room_changes' => RoomChangeRequest::where('student_user_id', $student->id)
                    ->whereIn('status', ['PENDING', 'UNDER_REVIEW'])
                    ->count(),
                'open_services' => ServiceRequest::where('student_user_id', $student->id)
                    ->whereIn('status', ['OPEN', 'ASSIGNED', 'IN_PROGRESS'])
                    ->count(),
                'upcoming_bookings' => CourtBooking::where('student_user_id', $student->id)
                    ->whereIn('status', ['PENDING', 'APPROVED'])
                    ->count(),
                'active_rentals' => EquipmentRental::where('student_user_id', $student->id)
                    ->whereIn('status', ['PENDING', 'APPROVED', 'ISSUED'])
                    ->count(),
            ],
        ]);
    }
}
