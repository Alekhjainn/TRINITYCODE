<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Role;
use App\Models\Room;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class RoomController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user()->loadMissing('role');
        $canViewOccupants = $user->hasRole(Role::ADMIN, Role::HOSTEL_MANAGER);

        // Accurate DB-level aggregates across all 2,500 rooms & 5 towers
        $occupancyByRoom = DB::table('users')
            ->select('room_id', DB::raw('COUNT(*) as occ'))
            ->where('is_active', true)
            ->whereNotNull('room_id')
            ->groupBy('room_id')
            ->pluck('occ', 'room_id');

        $allRoomStats = DB::table('rooms')
            ->select('id', 'block', 'room_type', 'capacity', 'status')
            ->get();

        $towers = ['T1', 'T2', 'T3', 'T4', 'T5'];
        $towerMap = [];
        foreach ($towers as $t) {
            $towerMap[$t] = [
                'tower' => $t,
                'total_rooms' => 0,
                'total_beds' => 0,
                'occupied' => 0,
                'vacant' => 0,
                'ac_rooms' => 0,
                'ac_vacant' => 0,
                'non_ac_rooms' => 0,
                'non_ac_vacant' => 0,
                'needs_cleaning' => 0,
                'maintenance' => 0,
            ];
        }

        $summary = [
            'total_rooms' => 0,
            'total_beds' => 0,
            'occupied' => 0,
            'vacant' => 0,
            'needs_cleaning' => 0,
            'maintenance' => 0,
            'ac' => ['rooms' => 0, 'total_beds' => 0, 'occupied' => 0, 'vacant' => 0],
            'non_ac' => ['rooms' => 0, 'total_beds' => 0, 'occupied' => 0, 'vacant' => 0],
        ];

        foreach ($allRoomStats as $row) {
            $occ = (int) ($occupancyByRoom[$row->id] ?? 0);
            $isAvail = $row->status === 'AVAILABLE';
            $vacant = $isAvail ? max(0, (int) $row->capacity - $occ) : 0;
            $typeKey = $row->room_type === 'AC' ? 'ac' : 'non_ac';

            $summary['total_rooms']++;
            $summary['occupied'] += $occ;
            $summary['vacant'] += $vacant;
            if ($isAvail) {
                $summary['total_beds'] += (int) $row->capacity;
            }
            if ($row->status === 'NEEDS_CLEANING') {
                $summary['needs_cleaning']++;
            }
            if ($row->status === 'MAINTENANCE') {
                $summary['maintenance']++;
            }

            $summary[$typeKey]['rooms']++;
            $summary[$typeKey]['occupied'] += $occ;
            $summary[$typeKey]['vacant'] += $vacant;
            if ($isAvail) {
                $summary[$typeKey]['total_beds'] += (int) $row->capacity;
            }

            if (isset($towerMap[$row->block])) {
                $towerMap[$row->block]['total_rooms']++;
                $towerMap[$row->block]['occupied'] += $occ;
                $towerMap[$row->block]['vacant'] += $vacant;
                if ($isAvail) {
                    $towerMap[$row->block]['total_beds'] += (int) $row->capacity;
                }
                if ($row->room_type === 'AC') {
                    $towerMap[$row->block]['ac_rooms']++;
                    $towerMap[$row->block]['ac_vacant'] += $vacant;
                } else {
                    $towerMap[$row->block]['non_ac_rooms']++;
                    $towerMap[$row->block]['non_ac_vacant'] += $vacant;
                }
                if ($row->status === 'NEEDS_CLEANING') {
                    $towerMap[$row->block]['needs_cleaning']++;
                }
                if ($row->status === 'MAINTENANCE') {
                    $towerMap[$row->block]['maintenance']++;
                }
            }
        }

        // Filtered & paginated room list
        $query = Room::withCount('occupants')->orderBy('block')->orderBy('room_number');

        if ($canViewOccupants) {
            $query->with(['occupants:id,name,student_id,email,phone,room_id,department']);
        }

        if ($tower = $request->query('tower', $request->query('block'))) {
            $query->where('block', strtoupper($tower));
        }

        if ($type = $request->query('room_type')) {
            $query->where('room_type', strtoupper($type));
        }

        if ($status = $request->query('status')) {
            $query->where('status', strtoupper($status));
        }

        if ($q = trim((string) $request->query('q', ''))) {
            $query->where(function ($sub) use ($q) {
                $sub->where('room_number', 'like', "%{$q}%")
                    ->orWhere('block', 'like', "%{$q}%");
            });
        }

        if ($request->boolean('only_vacant')) {
            $query->where('status', 'AVAILABLE')
                ->whereRaw('(SELECT COUNT(*) FROM users WHERE users.room_id = rooms.id AND users.is_active = 1) < rooms.capacity');
        }

        $perPage = min(100, max(10, (int) $request->query('per_page', 50)));
        $paginated = $query->paginate($perPage);

        return response()->json([
            'rooms' => $paginated->items(),
            'pagination' => [
                'current_page' => $paginated->currentPage(),
                'last_page' => $paginated->lastPage(),
                'per_page' => $paginated->perPage(),
                'total' => $paginated->total(),
            ],
            'summary' => $summary,
            'towers' => array_values($towerMap),
            'updated_at' => now()->toIso8601String(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'block' => ['required', Rule::in(['T1', 'T2', 'T3', 'T4', 'T5'])],
            'room_number' => ['required', 'string', 'max:30', 'unique:rooms,room_number'],
            'floor' => ['required', 'integer', 'min:1', 'max:20'],
            'room_type' => ['required', Rule::in(['AC', 'NON_AC'])],
            'capacity' => ['required', 'integer', 'min:1', 'max:6'],
            'monthly_fee' => ['required', 'integer', 'min:500', 'max:100000'],
            'status' => ['sometimes', Rule::in(['AVAILABLE', 'NEEDS_CLEANING', 'MAINTENANCE'])],
            'amenities' => ['nullable', 'array'],
        ]);

        $room = Room::create([
            'block' => strtoupper($validated['block']),
            'room_number' => strtoupper($validated['room_number']),
            'floor' => $validated['floor'],
            'room_type' => $validated['room_type'],
            'capacity' => $validated['capacity'],
            'monthly_fee' => $validated['monthly_fee'],
            'status' => $validated['status'] ?? 'AVAILABLE',
            'amenities' => $validated['amenities'] ?? [],
        ]);

        return response()->json([
            'message' => "Room {$room->room_number} added to Tower {$room->block}.",
            'room' => $room->loadCount('occupants'),
        ], 201);
    }

    public function update(Request $request, Room $room): JsonResponse
    {
        $validated = $request->validate([
            'capacity' => ['sometimes', 'integer', 'min:1', 'max:6'],
            'monthly_fee' => ['sometimes', 'integer', 'min:500', 'max:100000'],
            'status' => ['sometimes', Rule::in(['AVAILABLE', 'NEEDS_CLEANING', 'MAINTENANCE'])],
            'room_type' => ['sometimes', Rule::in(['AC', 'NON_AC'])],
            'amenities' => ['nullable', 'array'],
        ]);

        $currentOccupied = $room->occupants()->count();

        if (isset($validated['capacity']) && $validated['capacity'] < $currentOccupied) {
            return response()->json([
                'message' => "Cannot lower capacity below active occupancy ({$currentOccupied}).",
                'errors' => ['capacity' => ["Room currently has {$currentOccupied} assigned students."]],
            ], 422);
        }

        $room->fill($validated);
        $room->save();

        return response()->json([
            'message' => "Room {$room->room_number} status updated to {$room->status}.",
            'room' => $room->fresh()->loadCount('occupants'),
        ]);
    }
}
