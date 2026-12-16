<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Role;
use App\Models\Room;
use App\Models\RoomChangeRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class RoomChangeController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user()->loadMissing('role');

        $query = RoomChangeRequest::with([
            'student:id,name,student_id,email,department',
            'currentRoom:id,block,room_number,room_type',
            'requestedRoom:id,block,room_number,room_type',
            'reviewedBy:id,name,staff_id',
        ])->latest();

        if ($user->hasRole(Role::STUDENT)) {
            $query->where('student_user_id', $user->id);
        } elseif ($status = $request->query('status')) {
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

        $validated = $request->validate([
            'preferred_room_type' => ['required', Rule::in(['AC', 'NON_AC'])],
            'requested_room_id' => ['nullable', 'exists:rooms,id'],
            'reason' => ['required', 'string', 'min:10', 'max:1000'],
        ]);

        if (! empty($validated['requested_room_id'])) {
            if ((int) $validated['requested_room_id'] === (int) $user->room_id) {
                return response()->json([
                    'message' => 'Requested room must be different from your current assigned room.',
                    'errors' => ['requested_room_id' => ['Select a different room than your current room.']],
                ], 422);
            }

            $target = Room::withCount('occupants')->findOrFail($validated['requested_room_id']);
            if ($target->available_beds <= 0) {
                return response()->json([
                    'message' => "Room {$target->room_number} currently has no vacant beds.",
                    'errors' => ['requested_room_id' => ['Selected room has no available beds.']],
                ], 422);
            }
        }

        $now = now();
        $rcr = RoomChangeRequest::create([
            'request_code' => 'RCR-' . $now->format('Y') . '-' . strtoupper(Str::random(5)),
            'student_user_id' => $user->id,
            'current_room_id' => $user->room_id,
            'requested_room_id' => $validated['requested_room_id'] ?? null,
            'preferred_room_type' => $validated['preferred_room_type'],
            'reason' => $validated['reason'],
            'status' => 'PENDING',
            'status_history' => [
                [
                    'status' => 'PENDING',
                    'changed_by' => $user->name,
                    'role' => $user->role?->name ?? 'Student',
                    'note' => 'Room-change request submitted.',
                    'timestamp' => $now->toIso8601String(),
                ],
            ],
        ])->load(['currentRoom', 'requestedRoom', 'student:id,name,student_id']);

        return response()->json([
            'message' => "Room-change request {$rcr->request_code} submitted for hostel manager review.",
            'request' => $rcr,
        ], 201);
    }

    public function updateStatus(Request $request, RoomChangeRequest $roomChangeRequest): JsonResponse
    {
        $staff = $request->user()->loadMissing('role');

        $validated = $request->validate([
            'status' => ['required', Rule::in(['UNDER_REVIEW', 'APPROVED', 'REJECTED'])],
            'target_room_id' => ['nullable', 'exists:rooms,id'],
            'review_notes' => ['nullable', 'string', 'max:500'],
        ]);

        if (in_array($roomChangeRequest->status, ['APPROVED', 'REJECTED', 'CANCELLED'], true)) {
            return response()->json([
                'message' => "Request {$roomChangeRequest->request_code} is already finalized ({$roomChangeRequest->status}).",
            ], 422);
        }

        $result = DB::transaction(function () use ($validated, $roomChangeRequest, $staff) {
            $note = $validated['review_notes'] ?? '';
            $assignedRoomNumber = null;

            if ($validated['status'] === 'APPROVED') {
                $targetRoomId = $validated['target_room_id'] ?? $roomChangeRequest->requested_room_id;

                if ($targetRoomId) {
                    $room = Room::withCount('occupants')->lockForUpdate()->findOrFail($targetRoomId);
                } else {
                    $room = Room::withCount('occupants')
                        ->where('room_type', $roomChangeRequest->preferred_room_type)
                        ->where('status', 'AVAILABLE')
                        ->get()
                        ->first(fn (Room $r) => $r->available_beds > 0);
                }

                if (! $room || $room->available_beds <= 0) {
                    return [
                        'error' => true,
                        'message' => 'No vacant bed available in the selected or preferred room category.',
                    ];
                }

                $student = $roomChangeRequest->student()->lockForUpdate()->firstOrFail();
                $student->room_id = $room->id;
                $student->save();

                $roomChangeRequest->requested_room_id = $room->id;
                $assignedRoomNumber = $room->room_number;
                if (! $note) {
                    $note = "Approved and reassigned to {$room->block} · {$room->room_number}.";
                }
            } elseif (! $note) {
                $note = $validated['status'] === 'UNDER_REVIEW'
                    ? 'Moved to review queue.'
                    : 'Request declined by hostel office.';
            }

            $history = $roomChangeRequest->status_history ?? [];
            $history[] = [
                'status' => $validated['status'],
                'changed_by' => $staff->name,
                'role' => $staff->role?->name ?? 'Staff',
                'note' => $note,
                'timestamp' => now()->toIso8601String(),
            ];

            $roomChangeRequest->status = $validated['status'];
            $roomChangeRequest->reviewed_by_user_id = $staff->id;
            $roomChangeRequest->review_notes = $note;
            $roomChangeRequest->status_history = $history;
            $roomChangeRequest->save();

            return [
                'error' => false,
                'assigned_room' => $assignedRoomNumber,
            ];
        });

        if ($result['error']) {
            return response()->json(['message' => $result['message']], 422);
        }

        return response()->json([
            'message' => "Room-change request {$roomChangeRequest->request_code} updated to {$roomChangeRequest->status}.",
            'request' => $roomChangeRequest->fresh([
                'student:id,name,student_id,email,room_id',
                'currentRoom',
                'requestedRoom',
                'reviewedBy:id,name,staff_id',
            ]),
        ]);
    }

    public function cancel(Request $request, RoomChangeRequest $roomChangeRequest): JsonResponse
    {
        $user = $request->user()->loadMissing('role');

        if ($roomChangeRequest->student_user_id !== $user->id) {
            return response()->json(['message' => 'You can only cancel your own requests.'], 403);
        }

        if (! in_array($roomChangeRequest->status, ['PENDING', 'UNDER_REVIEW'], true)) {
            return response()->json(['message' => 'Only pending or under-review requests can be cancelled.'], 422);
        }

        $history = $roomChangeRequest->status_history ?? [];
        $history[] = [
            'status' => 'CANCELLED',
            'changed_by' => $user->name,
            'role' => $user->role?->name ?? 'Student',
            'note' => 'Cancelled by student.',
            'timestamp' => now()->toIso8601String(),
        ];

        $roomChangeRequest->update([
            'status' => 'CANCELLED',
            'status_history' => $history,
        ]);

        return response()->json([
            'message' => "Request {$roomChangeRequest->request_code} cancelled.",
            'request' => $roomChangeRequest->fresh(['currentRoom', 'requestedRoom']),
        ]);
    }
}
