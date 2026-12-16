<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Court;
use App\Models\CourtBooking;
use App\Models\EquipmentRental;
use App\Models\Role;
use App\Models\SportsEquipment;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class SportsController extends Controller
{
    public function courts(Request $request): JsonResponse
    {
        $date = $request->query('date', now()->toDateString());

        $courts = Court::orderBy('sport_type')->orderBy('name')->get()->map(function (Court $court) use ($date) {
            $slots = CourtBooking::where('court_id', $court->id)
                ->whereDate('booking_date', $date)
                ->whereIn('status', ['PENDING', 'APPROVED'])
                ->orderBy('start_time')
                ->get(['start_time', 'end_time', 'status']);

            return [
                'id' => $court->id,
                'code' => $court->code,
                'name' => $court->name,
                'sport_type' => $court->sport_type,
                'location' => $court->location,
                'open_time' => $court->open_time,
                'close_time' => $court->close_time,
                'slot_duration_minutes' => $court->slot_duration_minutes,
                'is_active' => $court->is_active,
                'maintenance_note' => $court->maintenance_note,
                'updated_at' => $court->updated_at?->toIso8601String(),
                'reserved_slots' => $slots,
            ];
        });

        return response()->json([
            'date' => $date,
            'courts' => $courts,
            'updated_at' => now()->toIso8601String(),
        ]);
    }

    public function storeCourt(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'max:32', 'unique:courts,code'],
            'name' => ['required', 'string', 'max:120'],
            'sport_type' => ['required', 'string', 'max:60'],
            'location' => ['required', 'string', 'max:120'],
            'open_time' => ['required', 'date_format:H:i'],
            'close_time' => ['required', 'date_format:H:i', 'after:open_time'],
            'slot_duration_minutes' => ['required', 'integer', 'min:30', 'max:180'],
            'is_active' => ['boolean'],
            'maintenance_note' => ['nullable', 'string', 'max:255'],
        ]);

        $court = Court::create([
            'code' => strtoupper($validated['code']),
            'name' => $validated['name'],
            'sport_type' => $validated['sport_type'],
            'location' => $validated['location'],
            'open_time' => $validated['open_time'],
            'close_time' => $validated['close_time'],
            'slot_duration_minutes' => $validated['slot_duration_minutes'],
            'is_active' => $validated['is_active'] ?? true,
            'maintenance_note' => $validated['maintenance_note'] ?? null,
        ]);

        return response()->json([
            'message' => "Court {$court->name} created.",
            'court' => $court,
        ], 201);
    }

    public function updateCourt(Request $request, Court $court): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['sometimes', 'string', 'max:120'],
            'location' => ['sometimes', 'string', 'max:120'],
            'open_time' => ['sometimes', 'date_format:H:i'],
            'close_time' => ['sometimes', 'date_format:H:i'],
            'slot_duration_minutes' => ['sometimes', 'integer', 'min:30', 'max:180'],
            'is_active' => ['sometimes', 'boolean'],
            'maintenance_note' => ['nullable', 'string', 'max:255'],
        ]);

        $open = $validated['open_time'] ?? $court->open_time;
        $close = $validated['close_time'] ?? $court->close_time;

        if ($close <= $open) {
            return response()->json([
                'message' => 'Closing time must be later than opening time.',
                'errors' => ['close_time' => ['Closing time must be after opening time.']],
            ], 422);
        }

        $court->fill($validated);
        $court->save();

        return response()->json([
            'message' => "Court {$court->name} schedule updated.",
            'court' => $court->fresh(),
        ]);
    }

    public function bookings(Request $request): JsonResponse
    {
        $user = $request->user()->loadMissing('role');

        $query = CourtBooking::with([
            'court:id,code,name,sport_type,location',
            'student:id,name,student_id,email,department',
            'reviewedBy:id,name,staff_id',
        ])->orderByDesc('booking_date')->orderBy('start_time');

        if ($user->hasRole(Role::STUDENT)) {
            $query->where('student_user_id', $user->id);
        } else {
            if ($courtId = $request->query('court_id')) {
                $query->where('court_id', $courtId);
            }
            if ($date = $request->query('booking_date')) {
                $query->whereDate('booking_date', $date);
            }
            if ($studentId = trim((string) $request->query('student_id', ''))) {
                $query->where('student_id_snapshot', 'like', "%{$studentId}%");
            }
            if ($status = $request->query('status')) {
                $query->where('status', strtoupper($status));
            }
        }

        return response()->json([
            'bookings' => $query->get(),
            'updated_at' => now()->toIso8601String(),
        ]);
    }

    public function storeBooking(Request $request): JsonResponse
    {
        $user = $request->user()->loadMissing('role');

        $validated = $request->validate([
            'court_id' => ['required', 'exists:courts,id'],
            'student_id' => ['nullable', 'string', 'max:40'],
            'booking_date' => ['required', 'date', 'after_or_equal:today'],
            'start_time' => ['required', 'date_format:H:i'],
            'end_time' => ['required', 'date_format:H:i', 'after:start_time'],
            'purpose' => ['nullable', 'string', 'max:180'],
        ]);

        if ($user->hasRole(Role::STUDENT)) {
            if (! empty($validated['student_id']) && strtoupper($validated['student_id']) !== strtoupper((string) $user->student_id)) {
                return response()->json([
                    'message' => 'Students can only submit court bookings under their own student ID.',
                    'errors' => ['student_id' => ['Student ID must match your signed-in account.']],
                ], 403);
            }
            $bookingStudent = $user;
        } else {
            $studentId = $validated['student_id'] ?? '';
            $bookingStudent = User::where('student_id', $studentId)
                ->whereHas('role', fn ($q) => $q->where('slug', Role::STUDENT))
                ->first();
            if (! $bookingStudent) {
                return response()->json([
                    'message' => 'Provide a valid active student ID for this booking.',
                    'errors' => ['student_id' => ['No student found for this student ID.']],
                ], 422);
            }
        }

        $result = DB::transaction(function () use ($validated, $bookingStudent) {
            $court = Court::lockForUpdate()->findOrFail($validated['court_id']);

            if (! $court->is_active) {
                return [
                    'status' => 422,
                    'message' => "{$court->name} is currently closed for maintenance.",
                ];
            }

            if ($validated['start_time'] < $court->open_time || $validated['end_time'] > $court->close_time) {
                return [
                    'status' => 422,
                    'message' => "Selected time must be within court operating hours ({$court->open_time} to {$court->close_time}).",
                ];
            }

            $conflict = CourtBooking::where('court_id', $court->id)
                ->whereDate('booking_date', $validated['booking_date'])
                ->whereIn('status', ['PENDING', 'APPROVED'])
                ->where('start_time', '<', $validated['end_time'])
                ->where('end_time', '>', $validated['start_time'])
                ->lockForUpdate()
                ->first();

            if ($conflict) {
                return [
                    'status' => 409,
                    'message' => "Time slot conflict: {$court->name} already has a {$conflict->status} booking from {$conflict->start_time} to {$conflict->end_time} on {$validated['booking_date']}.",
                ];
            }

            $booking = CourtBooking::create([
                'booking_code' => 'BK-' . now()->format('Y') . '-' . strtoupper(Str::random(5)),
                'court_id' => $court->id,
                'student_user_id' => $bookingStudent->id,
                'student_id_snapshot' => $bookingStudent->student_id,
                'booking_date' => $validated['booking_date'],
                'start_time' => $validated['start_time'],
                'end_time' => $validated['end_time'],
                'purpose' => $validated['purpose'] ?? 'Practice Session',
                'status' => 'PENDING',
            ])->load(['court:id,code,name,sport_type,location', 'student:id,name,student_id']);

            return [
                'status' => 201,
                'booking' => $booking,
            ];
        });

        if ($result['status'] !== 201) {
            return response()->json([
                'message' => $result['message'],
            ], $result['status']);
        }

        return response()->json([
            'message' => "Court booking {$result['booking']->booking_code} submitted for sports department confirmation.",
            'booking' => $result['booking'],
        ], 201);
    }

    public function updateBookingStatus(Request $request, CourtBooking $courtBooking): JsonResponse
    {
        $staff = $request->user();

        $validated = $request->validate([
            'status' => ['required', Rule::in(['APPROVED', 'REJECTED', 'COMPLETED', 'CANCELLED'])],
            'review_notes' => ['nullable', 'string', 'max:255'],
        ]);

        $result = DB::transaction(function () use ($validated, $courtBooking, $staff) {
            if ($validated['status'] === 'APPROVED') {
                $conflict = CourtBooking::where('court_id', $courtBooking->court_id)
                    ->where('id', '!=', $courtBooking->id)
                    ->whereDate('booking_date', $courtBooking->booking_date->toDateString())
                    ->where('status', 'APPROVED')
                    ->where('start_time', '<', $courtBooking->end_time)
                    ->where('end_time', '>', $courtBooking->start_time)
                    ->lockForUpdate()
                    ->first();

                if ($conflict) {
                    return [
                        'error' => true,
                        'message' => "Cannot approve: conflicts with approved booking {$conflict->booking_code} ({$conflict->start_time}-{$conflict->end_time}).",
                    ];
                }
            }

            $courtBooking->update([
                'status' => $validated['status'],
                'reviewed_by_user_id' => $staff->id,
                'review_notes' => $validated['review_notes'] ?? $courtBooking->review_notes,
            ]);

            return ['error' => false];
        });

        if ($result['error']) {
            return response()->json(['message' => $result['message']], 409);
        }

        return response()->json([
            'message' => "Booking {$courtBooking->booking_code} updated to {$courtBooking->status}.",
            'booking' => $courtBooking->fresh([
                'court:id,code,name,sport_type,location',
                'student:id,name,student_id,email',
                'reviewedBy:id,name,staff_id',
            ]),
        ]);
    }

    public function cancelBooking(Request $request, CourtBooking $courtBooking): JsonResponse
    {
        $user = $request->user();

        if ($courtBooking->student_user_id !== $user->id) {
            return response()->json(['message' => 'You can only cancel your own court bookings.'], 403);
        }

        if (! in_array($courtBooking->status, ['PENDING', 'APPROVED'], true)) {
            return response()->json(['message' => 'This booking can no longer be cancelled.'], 422);
        }

        $courtBooking->update([
            'status' => 'CANCELLED',
            'review_notes' => 'Cancelled by student.',
        ]);

        return response()->json([
            'message' => "Booking {$courtBooking->booking_code} cancelled.",
            'booking' => $courtBooking->fresh(['court']),
        ]);
    }

    public function equipment(): JsonResponse
    {
        return response()->json([
            'equipment' => SportsEquipment::orderBy('sport_type')->orderBy('name')->get(),
            'updated_at' => now()->toIso8601String(),
        ]);
    }

    public function storeEquipment(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'max:32', 'unique:sports_equipment,code'],
            'name' => ['required', 'string', 'max:120'],
            'sport_type' => ['required', 'string', 'max:60'],
            'total_quantity' => ['required', 'integer', 'min:1', 'max:500'],
            'condition_status' => ['sometimes', Rule::in(['GOOD', 'FAIR', 'MAINTENANCE'])],
        ]);

        $item = SportsEquipment::create([
            'code' => strtoupper($validated['code']),
            'name' => $validated['name'],
            'sport_type' => $validated['sport_type'],
            'total_quantity' => $validated['total_quantity'],
            'available_quantity' => $validated['total_quantity'],
            'condition_status' => $validated['condition_status'] ?? 'GOOD',
        ]);

        return response()->json([
            'message' => "Equipment {$item->name} added to inventory.",
            'equipment' => $item,
        ], 201);
    }

    public function updateEquipment(Request $request, SportsEquipment $sportsEquipment): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['sometimes', 'string', 'max:120'],
            'total_quantity' => ['sometimes', 'integer', 'min:0', 'max:500'],
            'available_quantity' => ['sometimes', 'integer', 'min:0', 'max:500'],
            'condition_status' => ['sometimes', Rule::in(['GOOD', 'FAIR', 'MAINTENANCE'])],
        ]);

        $total = $validated['total_quantity'] ?? $sportsEquipment->total_quantity;
        $available = $validated['available_quantity'] ?? min($sportsEquipment->available_quantity, $total);

        if ($available > $total) {
            return response()->json([
                'message' => 'Available quantity cannot exceed total quantity.',
                'errors' => ['available_quantity' => ['Must be less than or equal to total quantity.']],
            ], 422);
        }

        $sportsEquipment->fill($validated);
        $sportsEquipment->total_quantity = $total;
        $sportsEquipment->available_quantity = $available;
        $sportsEquipment->save();

        return response()->json([
            'message' => "Equipment {$sportsEquipment->name} updated.",
            'equipment' => $sportsEquipment->fresh(),
        ]);
    }

    public function rentals(Request $request): JsonResponse
    {
        $user = $request->user()->loadMissing('role');

        $query = EquipmentRental::with([
            'equipment:id,code,name,sport_type,available_quantity,total_quantity',
            'student:id,name,student_id,phone',
            'reviewedBy:id,name,staff_id',
        ])->latest();

        if ($user->hasRole(Role::STUDENT)) {
            $query->where('student_user_id', $user->id);
        } elseif ($status = $request->query('status')) {
            $query->where('status', strtoupper($status));
        }

        return response()->json([
            'rentals' => $query->get(),
            'updated_at' => now()->toIso8601String(),
        ]);
    }

    public function storeRental(Request $request): JsonResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'equipment_id' => ['required', 'exists:sports_equipment,id'],
            'quantity' => ['required', 'integer', 'min:1', 'max:5'],
            'rental_date' => ['required', 'date', 'after_or_equal:today'],
            'due_hours' => ['nullable', 'integer', 'min:1', 'max:72'],
            'notes' => ['nullable', 'string', 'max:255'],
        ]);

        $item = SportsEquipment::findOrFail($validated['equipment_id']);

        if ($item->condition_status === 'MAINTENANCE') {
            return response()->json([
                'message' => "{$item->name} is currently under maintenance.",
            ], 422);
        }

        if ($validated['quantity'] > $item->available_quantity) {
            return response()->json([
                'message' => "Only {$item->available_quantity} unit(s) of {$item->name} are currently available.",
                'errors' => ['quantity' => ['Requested quantity exceeds available stock.']],
            ], 422);
        }

        $rentalDate = \Carbon\Carbon::parse($validated['rental_date']);
        $dueAt = $rentalDate->copy()->setTime(19, 0)->addHours($validated['due_hours'] ?? 0);

        $rental = EquipmentRental::create([
            'rental_code' => 'RNT-' . now()->format('Y') . '-' . strtoupper(Str::random(5)),
            'equipment_id' => $item->id,
            'student_user_id' => $user->id,
            'quantity' => $validated['quantity'],
            'rental_date' => $validated['rental_date'],
            'due_at' => $dueAt,
            'status' => 'PENDING',
            'notes' => $validated['notes'] ?? null,
        ])->load(['equipment:id,code,name,sport_type', 'student:id,name,student_id']);

        return response()->json([
            'message' => "Equipment rental request {$rental->rental_code} submitted.",
            'rental' => $rental,
        ], 201);
    }

    public function updateRentalStatus(Request $request, EquipmentRental $equipmentRental): JsonResponse
    {
        $staff = $request->user();

        $validated = $request->validate([
            'status' => ['required', Rule::in(['APPROVED', 'ISSUED', 'RETURNED', 'REJECTED', 'CANCELLED'])],
            'notes' => ['nullable', 'string', 'max:255'],
        ]);

        $result = DB::transaction(function () use ($validated, $equipmentRental, $staff) {
            $equipment = SportsEquipment::lockForUpdate()->findOrFail($equipmentRental->equipment_id);
            $prevStatus = $equipmentRental->status;
            $nextStatus = $validated['status'];

            $holdsStock = fn (string $s): bool => in_array($s, ['APPROVED', 'ISSUED'], true);

            if (! $holdsStock($prevStatus) && $holdsStock($nextStatus)) {
                if ($equipment->available_quantity < $equipmentRental->quantity) {
                    return [
                        'error' => true,
                        'message' => "Insufficient available stock for {$equipment->name}.",
                    ];
                }
                $equipment->available_quantity -= $equipmentRental->quantity;
                $equipment->save();
            } elseif ($holdsStock($prevStatus) && ! $holdsStock($nextStatus)) {
                $equipment->available_quantity = min(
                    $equipment->total_quantity,
                    $equipment->available_quantity + $equipmentRental->quantity
                );
                $equipment->save();
            }

            $equipmentRental->status = $nextStatus;
            $equipmentRental->reviewed_by_user_id = $staff->id;
            if ($nextStatus === 'RETURNED') {
                $equipmentRental->returned_at = now();
            }
            if (array_key_exists('notes', $validated)) {
                $equipmentRental->notes = $validated['notes'];
            }
            $equipmentRental->save();

            return ['error' => false];
        });

        if ($result['error']) {
            return response()->json(['message' => $result['message']], 422);
        }

        return response()->json([
            'message' => "Rental {$equipmentRental->rental_code} updated to {$equipmentRental->status}.",
            'rental' => $equipmentRental->fresh([
                'equipment:id,code,name,sport_type,available_quantity,total_quantity',
                'student:id,name,student_id,phone',
                'reviewedBy:id,name,staff_id',
            ]),
        ]);
    }

    public function cancelRental(Request $request, EquipmentRental $equipmentRental): JsonResponse
    {
        $user = $request->user();

        if ($equipmentRental->student_user_id !== $user->id) {
            return response()->json(['message' => 'You can only cancel your own rental requests.'], 403);
        }

        if ($equipmentRental->status !== 'PENDING') {
            return response()->json(['message' => 'Only pending rental requests can be cancelled.'], 422);
        }

        $equipmentRental->update([
            'status' => 'CANCELLED',
            'notes' => 'Cancelled by student.',
        ]);

        return response()->json([
            'message' => "Rental request {$equipmentRental->rental_code} cancelled.",
            'rental' => $equipmentRental->fresh(['equipment']),
        ]);
    }
}
