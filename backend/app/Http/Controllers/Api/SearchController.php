<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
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

class SearchController extends Controller
{
    public function search(Request $request): JsonResponse
    {
        $user = $request->user()->loadMissing('role');
        $q = trim((string) $request->query('q', ''));

        if (mb_strlen($q) < 2) {
            return response()->json([
                'query' => $q,
                'results' => [],
            ]);
        }

        $results = [];
        $role = $user->role?->slug;

        // Rooms: Admin, Hostel Manager, or Student (room-change lookup)
        $rooms = Room::where('room_number', 'like', "%{$q}%")
            ->orWhere('block', 'like', "%{$q}%")
            ->limit(5)
            ->get();

        foreach ($rooms as $room) {
            $results[] = [
                'category' => 'Rooms',
                'id' => "room-{$room->id}",
                'title' => "Tower {$room->block} · Room {$room->room_number}",
                'subtitle' => "{$room->room_type} · {$room->available_beds} of {$room->capacity} beds vacant",
                'route' => match ($role) {
                    Role::ADMIN => '/admin/rooms',
                    Role::HOSTEL_MANAGER => '/manager/rooms',
                    default => '/student/room-change',
                },
            ];
        }

        // Service & Room-change requests (Student sees only own; Admin/Manager see all)
        if (in_array($role, [Role::ADMIN, Role::HOSTEL_MANAGER, Role::STUDENT], true)) {
            $serviceQuery = ServiceRequest::with('room:id,room_number')
                ->where(function ($sub) use ($q) {
                    $sub->where('request_code', 'like', "%{$q}%")
                        ->orWhere('title', 'like', "%{$q}%")
                        ->orWhere('category', 'like', "%{$q}%");
                });
            if ($role === Role::STUDENT) {
                $serviceQuery->where('student_user_id', $user->id);
            }
            foreach ($serviceQuery->limit(5)->get() as $srv) {
                $results[] = [
                    'category' => 'Service Requests',
                    'id' => "srv-{$srv->id}",
                    'title' => "{$srv->request_code} · {$srv->title}",
                    'subtitle' => "{$srv->category} · {$srv->status}",
                    'route' => match ($role) {
                        Role::ADMIN => '/admin/services',
                        Role::HOSTEL_MANAGER => '/manager/services',
                        default => '/student/services',
                    },
                ];
            }

            $rcrQuery = RoomChangeRequest::where(function ($sub) use ($q) {
                $sub->where('request_code', 'like', "%{$q}%")
                    ->orWhere('reason', 'like', "%{$q}%");
            });
            if ($role === Role::STUDENT) {
                $rcrQuery->where('student_user_id', $user->id);
            }
            foreach ($rcrQuery->limit(5)->get() as $rcr) {
                $results[] = [
                    'category' => 'Room Changes',
                    'id' => "rcr-{$rcr->id}",
                    'title' => "{$rcr->request_code} · {$rcr->preferred_room_type} Transfer",
                    'subtitle' => "Status: {$rcr->status}",
                    'route' => match ($role) {
                        Role::ADMIN => '/admin/room-changes',
                        Role::HOSTEL_MANAGER => '/manager/room-changes',
                        default => '/student/room-change',
                    },
                ];
            }
        }

        // Courts & Equipment
        foreach (Court::where('name', 'like', "%{$q}%")->orWhere('sport_type', 'like', "%{$q}%")->orWhere('code', 'like', "%{$q}%")->limit(5)->get() as $court) {
            $results[] = [
                'category' => 'Courts',
                'id' => "court-{$court->id}",
                'title' => "{$court->name} ({$court->code})",
                'subtitle' => "{$court->sport_type} · {$court->open_time}-{$court->close_time}",
                'route' => match ($role) {
                    Role::ADMIN => '/admin/sports',
                    Role::SPORTS_STAFF => '/sports/courts',
                    default => '/student/sports',
                },
            ];
        }

        foreach (SportsEquipment::where('name', 'like', "%{$q}%")->orWhere('sport_type', 'like', "%{$q}%")->orWhere('code', 'like', "%{$q}%")->limit(5)->get() as $item) {
            $results[] = [
                'category' => 'Equipment',
                'id' => "eq-{$item->id}",
                'title' => "{$item->name} ({$item->code})",
                'subtitle' => "{$item->available_quantity}/{$item->total_quantity} available",
                'route' => match ($role) {
                    Role::ADMIN => '/admin/sports',
                    Role::SPORTS_STAFF => '/sports/equipment',
                    default => '/student/rentals',
                },
            ];
        }

        // Bookings & Rentals (Student sees own; Sports Staff & Admin see all)
        if (in_array($role, [Role::ADMIN, Role::SPORTS_STAFF, Role::STUDENT], true)) {
            $bkQuery = CourtBooking::with('court:id,name')->where(function ($sub) use ($q) {
                $sub->where('booking_code', 'like', "%{$q}%")
                    ->orWhere('student_id_snapshot', 'like', "%{$q}%");
            });
            if ($role === Role::STUDENT) {
                $bkQuery->where('student_user_id', $user->id);
            }
            foreach ($bkQuery->limit(5)->get() as $bk) {
                $results[] = [
                    'category' => 'Court Bookings',
                    'id' => "bk-{$bk->id}",
                    'title' => "{$bk->booking_code} · " . ($bk->court?->name ?? 'Court'),
                    'subtitle' => "{$bk->student_id_snapshot} · {$bk->start_time}-{$bk->end_time} · {$bk->status}",
                    'route' => match ($role) {
                        Role::ADMIN => '/admin/sports',
                        Role::SPORTS_STAFF => '/sports/bookings',
                        default => '/student/sports',
                    },
                ];
            }

            $rntQuery = EquipmentRental::with('equipment:id,name')->where('rental_code', 'like', "%{$q}%");
            if ($role === Role::STUDENT) {
                $rntQuery->where('student_user_id', $user->id);
            }
            foreach ($rntQuery->limit(5)->get() as $rnt) {
                $results[] = [
                    'category' => 'Rentals',
                    'id' => "rnt-{$rnt->id}",
                    'title' => "{$rnt->rental_code} · " . ($rnt->equipment?->name ?? 'Gear'),
                    'subtitle' => "Qty {$rnt->quantity} · {$rnt->status}",
                    'route' => match ($role) {
                        Role::ADMIN => '/admin/sports',
                        Role::SPORTS_STAFF => '/sports/equipment',
                        default => '/student/rentals',
                    },
                ];
            }
        }

        // Admin-only Users & FAQ Requests
        if ($role === Role::ADMIN) {
            $users = User::with('role:id,slug,name')
                ->where(function ($sub) use ($q) {
                    $sub->where('name', 'like', "%{$q}%")
                        ->orWhere('email', 'like', "%{$q}%")
                        ->orWhere('student_id', 'like', "%{$q}%")
                        ->orWhere('staff_id', 'like', "%{$q}%");
                })
                ->limit(5)
                ->get();

            foreach ($users as $u) {
                $results[] = [
                    'category' => 'Users',
                    'id' => "user-{$u->id}",
                    'title' => $u->name,
                    'subtitle' => ($u->role?->name ?? 'User') . ' · ' . ($u->student_id ?? $u->staff_id ?? $u->email),
                    'route' => '/admin/users',
                ];
            }

            foreach (FaqRequest::where('request_code', 'like', "%{$q}%")->orWhere('question', 'like', "%{$q}%")->limit(5)->get() as $faq) {
                $results[] = [
                    'category' => 'FAQ Requests',
                    'id' => "faq-{$faq->id}",
                    'title' => "{$faq->request_code} · {$faq->category}",
                    'subtitle' => $faq->status,
                    'route' => '/admin/faq-requests',
                ];
            }
        }

        return response()->json([
            'query' => $q,
            'results' => $results,
        ]);
    }
}
