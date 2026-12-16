<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Role;
use App\Models\Room;
use App\Models\ServiceRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class ServiceRequestController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user()->loadMissing('role');

        $query = ServiceRequest::with([
            'student:id,name,student_id,phone',
            'room:id,block,room_number,room_type,status',
            'assignedTo:id,name,staff_id',
        ])->latest();

        if ($user->hasRole(Role::STUDENT)) {
            $query->where('student_user_id', $user->id);
        }

        if ($category = $request->query('category')) {
            $query->where('category', strtoupper($category));
        }

        if ($status = $request->query('status')) {
            $query->where('status', strtoupper($status));
        }

        return response()->json([
            'requests' => $query->get(),
            'updated_at' => now()->toIso8601String(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $user = $request->user()->loadMissing(['role', 'room']);

        if (! $user->room_id) {
            return response()->json([
                'message' => 'A hostel room assignment is required before submitting a cleaning or room service request.',
            ], 422);
        }

        $validated = $request->validate([
            'category' => ['required', Rule::in(['CLEANING', 'ROOM_SERVICE'])],
            'title' => ['required', 'string', 'min:4', 'max:140'],
            'details' => ['required', 'string', 'min:6', 'max:1000'],
            'preferred_slot' => ['nullable', 'string', 'max:80'],
            'priority' => ['sometimes', Rule::in(['NORMAL', 'URGENT'])],
        ]);

        $now = now();
        $serviceRequest = ServiceRequest::create([
            'request_code' => 'SRV-' . $now->format('Y') . '-' . strtoupper(Str::random(5)),
            'student_user_id' => $user->id,
            'room_id' => $user->room_id,
            'category' => $validated['category'],
            'title' => $validated['title'],
            'details' => $validated['details'],
            'preferred_slot' => $validated['preferred_slot'] ?? 'Next Available Slot',
            'priority' => $validated['priority'] ?? 'NORMAL',
            'status' => 'OPEN',
            'status_history' => [
                [
                    'status' => 'OPEN',
                    'changed_by' => $user->name,
                    'role' => $user->role?->name ?? 'Student',
                    'note' => 'Service request logged for room ' . ($user->room?->room_number ?? '') . '.',
                    'timestamp' => $now->toIso8601String(),
                ],
            ],
        ])->load(['room:id,block,room_number,room_type,status', 'student:id,name,student_id']);

        return response()->json([
            'message' => "Request {$serviceRequest->request_code} created.",
            'request' => $serviceRequest,
        ], 201);
    }

    public function updateStatus(Request $request, ServiceRequest $serviceRequest): JsonResponse
    {
        $staff = $request->user()->loadMissing('role');

        $validated = $request->validate([
            'status' => ['required', Rule::in(['OPEN', 'ASSIGNED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'])],
            'staff_notes' => ['nullable', 'string', 'max:500'],
        ]);

        $history = $serviceRequest->status_history ?? [];
        $history[] = [
            'status' => $validated['status'],
            'changed_by' => $staff->name,
            'role' => $staff->role?->name ?? 'Hostel Manager',
            'note' => $validated['staff_notes'] ?? "Status updated to {$validated['status']}.",
            'timestamp' => now()->toIso8601String(),
        ];

        $serviceRequest->status = $validated['status'];
        $serviceRequest->assigned_to_user_id = $staff->id;
        if (array_key_exists('staff_notes', $validated)) {
            $serviceRequest->staff_notes = $validated['staff_notes'];
        }
        $serviceRequest->status_history = $history;
        $serviceRequest->save();

        // When a cleaning request is approved/completed, mark a NEEDS_CLEANING room back to AVAILABLE
        if ($validated['status'] === 'COMPLETED' && $serviceRequest->category === 'CLEANING' && $serviceRequest->room_id) {
            Room::where('id', $serviceRequest->room_id)
                ->where('status', 'NEEDS_CLEANING')
                ->update(['status' => 'AVAILABLE']);
        }

        return response()->json([
            'message' => "Service request {$serviceRequest->request_code} marked as {$serviceRequest->status}.",
            'request' => $serviceRequest->fresh([
                'student:id,name,student_id,phone',
                'room:id,block,room_number,room_type,status',
                'assignedTo:id,name,staff_id',
            ]),
        ]);
    }

    public function cancel(Request $request, ServiceRequest $serviceRequest): JsonResponse
    {
        $user = $request->user()->loadMissing('role');

        if ($serviceRequest->student_user_id !== $user->id) {
            return response()->json(['message' => 'You can only cancel your own service requests.'], 403);
        }

        if ($serviceRequest->status !== 'OPEN') {
            return response()->json(['message' => 'Only open service requests can be cancelled.'], 422);
        }

        $history = $serviceRequest->status_history ?? [];
        $history[] = [
            'status' => 'CANCELLED',
            'changed_by' => $user->name,
            'role' => $user->role?->name ?? 'Student',
            'note' => 'Cancelled by student.',
            'timestamp' => now()->toIso8601String(),
        ];

        $serviceRequest->update([
            'status' => 'CANCELLED',
            'status_history' => $history,
        ]);

        return response()->json([
            'message' => "Service request {$serviceRequest->request_code} cancelled.",
            'request' => $serviceRequest->fresh(['room']),
        ]);
    }
}
