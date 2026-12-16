<?php

namespace Database\Seeders;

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
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $demoPassword = env('DEMO_SEED_PASSWORD', 'CampusDemo#2026');
        $hashedDemoPassword = Hash::make($demoPassword);
        $now = now();
        $today = $now->toDateString();

        $adminRole = Role::updateOrCreate(
            ['slug' => Role::ADMIN],
            ['name' => 'Administrator', 'description' => 'Private campus operations, tower attendance, room changes, and FAQ oversight']
        );
        $studentRole = Role::updateOrCreate(
            ['slug' => Role::STUDENT],
            ['name' => 'Hostel Student', 'description' => 'Resident student portal for attendance QR, room changes, cleaning, and sports bookings']
        );
        $managerRole = Role::updateOrCreate(
            ['slug' => Role::HOSTEL_MANAGER],
            ['name' => 'Hostel Manager', 'description' => 'Tower room vacancies, attendance status, cleaning approvals, and maintenance']
        );
        $sportsRole = Role::updateOrCreate(
            ['slug' => Role::SPORTS_STAFF],
            ['name' => 'Sports Staff', 'description' => 'Court schedules, conflict-free bookings, and equipment rentals']
        );

        // Seed 5 towers (T1..T5), 500 rooms per tower, capacity 3 persons per room (2,500 rooms total)
        if (Room::count() === 0) {
            $towers = ['T1', 'T2', 'T3', 'T4', 'T5'];
            $acAmenities = json_encode(['Split AC', 'Attached Bath', '3 Study Desks', 'Wi-Fi 6']);
            $nonAcAmenities = json_encode(['Ceiling Fans', '3 Study Desks', 'Wi-Fi 6', 'Wardrobes']);

            foreach ($towers as $tower) {
                $batch = [];
                for ($num = 1; $num <= 500; $num++) {
                    $floor = (int) ceil($num / 50);
                    $isAc = $num <= 200; // 200 AC + 300 Non-AC per tower
                    $roomNumber = sprintf('%s-%03d', $tower, $num);

                    $status = 'AVAILABLE';
                    if ($num === 496 || $num === 497) {
                        $status = 'MAINTENANCE';
                    } elseif ($num >= 498) {
                        $status = 'NEEDS_CLEANING';
                    }

                    $batch[] = [
                        'block' => $tower,
                        'room_number' => $roomNumber,
                        'floor' => $floor,
                        'room_type' => $isAc ? 'AC' : 'NON_AC',
                        'capacity' => 3,
                        'monthly_fee' => $isAc ? 6800 : 4200,
                        'status' => $status,
                        'amenities' => $isAc ? $acAmenities : $nonAcAmenities,
                        'created_at' => $now,
                        'updated_at' => $now,
                    ];
                }
                Room::insert($batch);
            }
        }

        $t1AcRoom = Room::where('room_number', 'T1-005')->firstOrFail();
        $t1CleanRoom = Room::where('room_number', 'T1-498')->firstOrFail();
        $t1Room1 = Room::where('room_number', 'T1-001')->firstOrFail();
        $t2AcRoom = Room::where('room_number', 'T2-100')->firstOrFail();
        $t3Room1 = Room::where('room_number', 'T3-290')->firstOrFail();

        User::updateOrCreate(['email' => 'admin@campusgrid.demo'], [
            'role_id' => $adminRole->id,
            'name' => 'Dr. Kavita Rao',
            'staff_id' => 'ADM-001',
            'phone' => '+91 98200 11001',
            'department' => 'Campus Operations',
            'password' => $hashedDemoPassword,
            'is_active' => true,
            'on_duty_date' => $today,
            'checked_in_at' => $now->copy()->subHours(4),
        ]);

        $manager1 = User::updateOrCreate(['email' => 'manager@campusgrid.demo'], [
            'role_id' => $managerRole->id,
            'name' => 'Rohan Kulkarni',
            'staff_id' => 'HM-104',
            'phone' => '+91 98200 22004',
            'department' => 'Hostel Administration',
            'password' => $hashedDemoPassword,
            'is_active' => true,
            'on_duty_date' => $today,
            'checked_in_at' => $now->copy()->subHours(3),
        ]);

        User::updateOrCreate(['email' => 'ananya.manager@campusgrid.demo'], [
            'role_id' => $managerRole->id,
            'name' => 'Ananya Iyer',
            'staff_id' => 'HM-105',
            'phone' => '+91 98200 22005',
            'department' => 'Hostel Administration',
            'password' => $hashedDemoPassword,
            'is_active' => true,
            'on_duty_date' => $today,
            'checked_in_at' => $now->copy()->subHours(2),
        ]);

        User::updateOrCreate(['email' => 'vikram.manager@campusgrid.demo'], [
            'role_id' => $managerRole->id,
            'name' => 'Vikram Mehta',
            'staff_id' => 'HM-106',
            'phone' => '+91 98200 22006',
            'department' => 'Hostel Administration',
            'password' => $hashedDemoPassword,
            'is_active' => true,
            'on_duty_date' => null,
            'checked_in_at' => null,
        ]);

        $sportsStaff = User::updateOrCreate(['email' => 'sports@campusgrid.demo'], [
            'role_id' => $sportsRole->id,
            'name' => 'Meera Deshmukh',
            'staff_id' => 'SP-208',
            'phone' => '+91 98200 33008',
            'department' => 'Athletics & Recreation',
            'password' => $hashedDemoPassword,
            'is_active' => true,
        ]);

        // Named core demo students
        $aarav = User::updateOrCreate(['email' => 'student@campusgrid.demo'], [
            'role_id' => $studentRole->id,
            'name' => 'Aarav Sharma',
            'student_id' => 'STU-2026-101',
            'phone' => '+91 98111 40101',
            'department' => 'Computer Science',
            'room_id' => $t1AcRoom->id,
            'qr_attendance_secret' => 'att-stu2026101-demo101',
            'password' => $hashedDemoPassword,
            'is_active' => true,
        ]);

        $nisha = User::updateOrCreate(['email' => 'nisha.patel@campusgrid.demo'], [
            'role_id' => $studentRole->id,
            'name' => 'Nisha Patel',
            'student_id' => 'STU-2026-102',
            'phone' => '+91 98111 40102',
            'department' => 'Architecture',
            'room_id' => $t1Room1->id,
            'qr_attendance_secret' => 'att-stu2026102-demo102',
            'password' => $hashedDemoPassword,
            'is_active' => true,
        ]);

        $dev = User::updateOrCreate(['email' => 'dev.verma@campusgrid.demo'], [
            'role_id' => $studentRole->id,
            'name' => 'Dev Verma',
            'student_id' => 'STU-2026-103',
            'phone' => '+91 98111 40103',
            'department' => 'Mechanical Engineering',
            'room_id' => $t1AcRoom->id,
            'qr_attendance_secret' => 'att-stu2026103-demo103',
            'password' => $hashedDemoPassword,
            'is_active' => true,
        ]);

        // Seed remaining students for a total of 1,100 students unequally distributed across T1..T5:
        // T1: 340, T2: 275, T3: 210, T4: 165, T5: 110 (Total = 1,100)
        // Resulting unequal vacancies (out of 1,485 active beds/tower): T1: 1145, T2: 1210, T3: 1275, T4: 1320, T5: 1375
        $existingStudentCount = User::where('role_id', $studentRole->id)->count();
        if ($existingStudentCount < 1100) {
            $towerTargets = [
                'T1' => ['total' => 340, 'present' => 268, 'ac_share' => 155],
                'T2' => ['total' => 275, 'present' => 214, 'ac_share' => 120],
                'T3' => ['total' => 210, 'present' => 158, 'ac_share' => 90],
                'T4' => ['total' => 165, 'present' => 122, 'ac_share' => 70],
                'T5' => ['total' => 110, 'present' => 78, 'ac_share' => 45],
            ];

            $firstNames = ['Aarav', 'Vivaan', 'Aditya', 'Vihaan', 'Arjun', 'Sai', 'Reyansh', 'Ayaan', 'Krishna', 'Ishaan', 'Ananya', 'Diya', 'Saanvi', 'Aadhya', 'Kiara', 'Myra', 'Ira', 'Riya', 'Tara', 'Meera'];
            $lastNames = ['Sharma', 'Patel', 'Verma', 'Nair', 'Kulkarni', 'Joshi', 'Menon', 'Rao', 'Singh', 'Das', 'Kapoor', 'Bose', 'Iyer', 'Shah', 'Gupta', 'Choudhary', 'Desai', 'Bhat', 'Mishra', 'Reddy'];
            $depts = ['Computer Science', 'Mechanical Engineering', 'Electrical Engineering', 'Civil Engineering', 'Architecture', 'Data Science', 'Biotechnology', 'Economics', 'Physics', 'Robotics'];

            // Track room occupancy already assigned (Aarav & Dev in T1-005, Nisha in T1-001)
            $usedInRoom = [
                $t1AcRoom->id => 2,
                $t1Room1->id => 1,
            ];

            $seq = 104;
            $studentRows = [];
            $presentMapBySid = [
                $aarav->student_id => true,
                $nisha->student_id => true,
                $dev->student_id => false,
            ];

            foreach ($towerTargets as $tower => $cfg) {
                $alreadyInTower = $tower === 'T1' ? 3 : 0; // Aarav, Nisha, Dev are in T1
                $alreadyPresent = $tower === 'T1' ? 2 : 0; // Aarav, Nisha present
                $needed = $cfg['total'] - $alreadyInTower;
                $neededPresent = $cfg['present'] - $alreadyPresent;

                $acRooms = Room::where('block', $tower)
                    ->where('status', 'AVAILABLE')
                    ->where('room_type', 'AC')
                    ->orderBy('room_number')
                    ->get(['id', 'capacity']);

                $nonAcRooms = Room::where('block', $tower)
                    ->where('status', 'AVAILABLE')
                    ->where('room_type', 'NON_AC')
                    ->orderBy('room_number')
                    ->get(['id', 'capacity']);

                $acIdx = 0;
                $nonAcIdx = 0;

                for ($i = 0; $i < $needed; $i++) {
                    $preferAc = $i < $cfg['ac_share'];
                    $roomPool = $preferAc ? $acRooms : $nonAcRooms;
                    $idxRef = &$acIdx;
                    if (! $preferAc) {
                        $idxRef = &$nonAcIdx;
                    }

                    while ($idxRef < $roomPool->count()) {
                        $cand = $roomPool[$idxRef];
                        $occ = $usedInRoom[$cand->id] ?? 0;
                        if ($occ < $cand->capacity) {
                            $usedInRoom[$cand->id] = $occ + 1;
                            $assignedRoomId = $cand->id;
                            break;
                        }
                        $idxRef++;
                    }

                    $sid = sprintf('STU-2026-%04d', $seq);
                    $fn = $firstNames[($seq + $i) % count($firstNames)];
                    $ln = $lastNames[($seq * 3 + $i) % count($lastNames)];
                    $dept = $depts[($seq + $i) % count($depts)];

                    $studentRows[] = [
                        'role_id' => $studentRole->id,
                        'name' => "{$fn} {$ln}",
                        'email' => sprintf('stu%04d@campusgrid.demo', $seq),
                        'student_id' => $sid,
                        'phone' => sprintf('+91 9811%06d', $seq),
                        'department' => $dept,
                        'room_id' => $assignedRoomId,
                        'qr_attendance_secret' => sprintf('att-%s-%s', strtolower(str_replace('-', '', $sid)), substr(md5($sid), 0, 8)),
                        'password' => $hashedDemoPassword,
                        'is_active' => true,
                        'created_at' => $now,
                        'updated_at' => $now,
                    ];

                    $presentMapBySid[$sid] = $i < $neededPresent;
                    $seq++;
                }
            }

            foreach (array_chunk($studentRows, 250) as $chunk) {
                User::insert($chunk);
            }

            if (AttendanceEvent::count() === 0) {
                $allStudents = User::where('role_id', $studentRole->id)->get(['id', 'student_id']);
                $attRows = [];
                $attNum = 1001;
                foreach ($allStudents as $stu) {
                    if (! ($presentMapBySid[$stu->student_id] ?? false)) {
                        continue;
                    }
                    $attRows[] = [
                        'event_code' => 'ATT-2026-' . $attNum++,
                        'student_user_id' => $stu->id,
                        'recorded_by_user_id' => $manager1->id,
                        'scanner_label' => 'Attendance QR',
                        'status' => 'PRESENT',
                        'token_type' => 'ATTENDANCE',
                        'notes' => 'Verified via Attendance QR',
                        'recorded_at' => $now->copy()->subMinutes(($attNum % 180) + 5),
                        'created_at' => $now,
                        'updated_at' => $now,
                    ];
                }
                foreach (array_chunk($attRows, 250) as $chunk) {
                    AttendanceEvent::insert($chunk);
                }
            }
        }

        if (RoomChangeRequest::count() === 0) {
            RoomChangeRequest::create([
                'request_code' => 'RCR-2026-3001',
                'student_user_id' => $aarav->id,
                'current_room_id' => $t1AcRoom->id,
                'requested_room_id' => $t2AcRoom->id,
                'preferred_room_type' => 'AC',
                'reason' => 'Requesting shift to Tower T2 AC room near study hall.',
                'status' => 'UNDER_REVIEW',
                'reviewed_by_user_id' => $manager1->id,
                'review_notes' => 'Checking vacant bed allocation in Tower T2.',
                'status_history' => [
                    [
                        'status' => 'PENDING',
                        'changed_by' => $aarav->name,
                        'role' => 'Hostel Student',
                        'note' => 'Submitted room-change request.',
                        'timestamp' => $now->copy()->subDays(2)->toIso8601String(),
                    ],
                    [
                        'status' => 'UNDER_REVIEW',
                        'changed_by' => $manager1->name,
                        'role' => 'Hostel Manager',
                        'note' => 'Checking vacant bed allocation in Tower T2.',
                        'timestamp' => $now->copy()->subDay()->toIso8601String(),
                    ],
                ],
            ]);

            RoomChangeRequest::create([
                'request_code' => 'RCR-2026-3002',
                'student_user_id' => $dev->id,
                'current_room_id' => $t1AcRoom->id,
                'requested_room_id' => $t3Room1->id,
                'preferred_room_type' => 'NON_AC',
                'reason' => 'Prefer a Non-AC room in Tower T3 with project teammates.',
                'status' => 'PENDING',
                'status_history' => [
                    [
                        'status' => 'PENDING',
                        'changed_by' => $dev->name,
                        'role' => 'Hostel Student',
                        'note' => 'Submitted room-change request.',
                        'timestamp' => $now->copy()->subHours(8)->toIso8601String(),
                    ],
                ],
            ]);
        }

        if (ServiceRequest::count() === 0) {
            ServiceRequest::create([
                'request_code' => 'SRV-2026-4001',
                'student_user_id' => $aarav->id,
                'room_id' => $t1AcRoom->id,
                'category' => 'CLEANING',
                'title' => 'Deep floor & window cleaning',
                'details' => 'Sweeping, mopping, and window sill dusting for 3-bed room.',
                'preferred_slot' => '16:00 - 17:00',
                'priority' => 'NORMAL',
                'status' => 'OPEN',
                'status_history' => [
                    [
                        'status' => 'OPEN',
                        'changed_by' => $aarav->name,
                        'role' => 'Hostel Student',
                        'note' => 'Cleaning request logged.',
                        'timestamp' => $now->copy()->subHours(3)->toIso8601String(),
                    ],
                ],
            ]);

            ServiceRequest::create([
                'request_code' => 'SRV-2026-4002',
                'student_user_id' => $nisha->id,
                'room_id' => $t1CleanRoom->id,
                'category' => 'CLEANING',
                'title' => 'Post-inspection room sanitization',
                'details' => 'Room T1-498 requires full cleaning approval before resident check-in.',
                'preferred_slot' => '14:00 - 15:00',
                'priority' => 'URGENT',
                'status' => 'ASSIGNED',
                'assigned_to_user_id' => $manager1->id,
                'staff_notes' => 'Housekeeping crew assigned for cleaning approval.',
                'status_history' => [
                    [
                        'status' => 'OPEN',
                        'changed_by' => $nisha->name,
                        'role' => 'Hostel Student',
                        'note' => 'Cleaning request logged.',
                        'timestamp' => $now->copy()->subHours(4)->toIso8601String(),
                    ],
                    [
                        'status' => 'ASSIGNED',
                        'changed_by' => $manager1->name,
                        'role' => 'Hostel Manager',
                        'note' => 'Housekeeping crew assigned for cleaning approval.',
                        'timestamp' => $now->copy()->subHours(2)->toIso8601String(),
                    ],
                ],
            ]);

            ServiceRequest::create([
                'request_code' => 'SRV-2026-4003',
                'student_user_id' => $nisha->id,
                'room_id' => $t1Room1->id,
                'category' => 'ROOM_SERVICE',
                'title' => 'Desk lamp replacement & fan check',
                'details' => 'LED study lamp flickers intermittently; requesting spare lamp.',
                'preferred_slot' => '15:00 - 16:00',
                'priority' => 'NORMAL',
                'status' => 'IN_PROGRESS',
                'assigned_to_user_id' => $manager1->id,
                'staff_notes' => 'Technician dispatched to Tower T1.',
                'status_history' => [
                    [
                        'status' => 'OPEN',
                        'changed_by' => $nisha->name,
                        'role' => 'Hostel Student',
                        'note' => 'Room service logged.',
                        'timestamp' => $now->copy()->subHours(5)->toIso8601String(),
                    ],
                    [
                        'status' => 'IN_PROGRESS',
                        'changed_by' => $manager1->name,
                        'role' => 'Hostel Manager',
                        'note' => 'Technician dispatched to Tower T1.',
                        'timestamp' => $now->copy()->subHour()->toIso8601String(),
                    ],
                ],
            ]);
        }

        if (FaqRequest::count() === 0) {
            FaqRequest::create([
                'request_code' => 'FAQ-2026-101',
                'user_id' => $aarav->id,
                'requester_name' => $aarav->name,
                'requester_email' => $aarav->email,
                'portal_role' => 'student',
                'category' => 'Attendance QR',
                'question' => 'Can the Attendance QR pass be refreshed if a student transfers to a new tower?',
                'status' => 'OPEN',
            ]);

            FaqRequest::create([
                'request_code' => 'FAQ-2026-102',
                'user_id' => $dev->id,
                'requester_name' => $dev->name,
                'requester_email' => $dev->email,
                'portal_role' => 'student',
                'category' => 'Room Change',
                'question' => 'How long does room cleaning approval take before moving into an AC room?',
                'status' => 'ANSWERED',
                'admin_answer' => 'Cleaning approval typically completes within 4 business hours once marked by housekeeping.',
            ]);
        }

        $courts = [
            Court::updateOrCreate(['code' => 'CRT-BDM-01'], [
                'name' => 'Indoor Badminton Court A', 'sport_type' => 'Badminton', 'location' => 'Sports Complex Level 1',
                'open_time' => '06:00', 'close_time' => '22:00', 'slot_duration_minutes' => 60, 'is_active' => true,
            ]),
            Court::updateOrCreate(['code' => 'CRT-BDM-02'], [
                'name' => 'Indoor Badminton Court B', 'sport_type' => 'Badminton', 'location' => 'Sports Complex Level 1',
                'open_time' => '06:00', 'close_time' => '22:00', 'slot_duration_minutes' => 60, 'is_active' => true,
            ]),
            Court::updateOrCreate(['code' => 'CRT-BSK-01'], [
                'name' => 'Outdoor Basketball Arena', 'sport_type' => 'Basketball', 'location' => 'East Pavilion',
                'open_time' => '06:00', 'close_time' => '21:00', 'slot_duration_minutes' => 60, 'is_active' => true,
            ]),
            Court::updateOrCreate(['code' => 'CRT-TEN-01'], [
                'name' => 'Synthetic Tennis Court 1', 'sport_type' => 'Tennis', 'location' => 'West Grounds',
                'open_time' => '06:00', 'close_time' => '20:00', 'slot_duration_minutes' => 60, 'is_active' => true,
            ]),
            Court::updateOrCreate(['code' => 'CRT-SQH-01'], [
                'name' => 'Glass Squash Court 2', 'sport_type' => 'Squash', 'location' => 'Sports Complex Level 2',
                'open_time' => '07:00', 'close_time' => '21:00', 'slot_duration_minutes' => 45, 'is_active' => false,
                'maintenance_note' => 'Maple floor resurfacing until Friday.',
            ]),
        ];

        $tomorrow = $now->copy()->addDay()->toDateString();

        if (CourtBooking::count() === 0) {
            CourtBooking::create([
                'booking_code' => 'BK-2026-5001',
                'court_id' => $courts[0]->id,
                'student_user_id' => $aarav->id,
                'student_id_snapshot' => $aarav->student_id,
                'booking_date' => $today,
                'start_time' => '17:00',
                'end_time' => '18:00',
                'purpose' => 'Doubles practice session',
                'status' => 'APPROVED',
                'reviewed_by_user_id' => $sportsStaff->id,
                'review_notes' => 'Confirmed for Court A.',
            ]);
            CourtBooking::create([
                'booking_code' => 'BK-2026-5002',
                'court_id' => $courts[2]->id,
                'student_user_id' => $nisha->id,
                'student_id_snapshot' => $nisha->student_id,
                'booking_date' => $tomorrow,
                'start_time' => '18:00',
                'end_time' => '19:00',
                'purpose' => 'Inter-hostel scrimmage',
                'status' => 'PENDING',
            ]);
        }

        $equipment = [
            SportsEquipment::updateOrCreate(['code' => 'EQ-BDM-01'], [
                'name' => 'Yonex Astrox Badminton Racket', 'sport_type' => 'Badminton',
                'total_quantity' => 14, 'available_quantity' => 12, 'condition_status' => 'GOOD',
            ]),
            SportsEquipment::updateOrCreate(['code' => 'EQ-BDM-02'], [
                'name' => 'Feather Shuttlecock Tube (6 pcs)', 'sport_type' => 'Badminton',
                'total_quantity' => 20, 'available_quantity' => 18, 'condition_status' => 'GOOD',
            ]),
            SportsEquipment::updateOrCreate(['code' => 'EQ-BSK-01'], [
                'name' => 'Spalding TF-1000 Basketball', 'sport_type' => 'Basketball',
                'total_quantity' => 8, 'available_quantity' => 7, 'condition_status' => 'GOOD',
            ]),
            SportsEquipment::updateOrCreate(['code' => 'EQ-TEN-01'], [
                'name' => 'Wilson Pro Tennis Racket Set', 'sport_type' => 'Tennis',
                'total_quantity' => 6, 'available_quantity' => 6, 'condition_status' => 'GOOD',
            ]),
            SportsEquipment::updateOrCreate(['code' => 'EQ-TT-01'], [
                'name' => 'Stiga Table Tennis Paddle Pair', 'sport_type' => 'Table Tennis',
                'total_quantity' => 10, 'available_quantity' => 9, 'condition_status' => 'FAIR',
            ]),
        ];

        if (EquipmentRental::count() === 0) {
            EquipmentRental::create([
                'rental_code' => 'RNT-2026-6001',
                'equipment_id' => $equipment[0]->id,
                'student_user_id' => $aarav->id,
                'quantity' => 2,
                'rental_date' => $today,
                'due_at' => $now->copy()->setTime(20, 0),
                'status' => 'ISSUED',
                'reviewed_by_user_id' => $sportsStaff->id,
                'notes' => 'Issued with court booking BK-2026-5001.',
            ]);
            EquipmentRental::create([
                'rental_code' => 'RNT-2026-6002',
                'equipment_id' => $equipment[2]->id,
                'student_user_id' => $dev->id,
                'quantity' => 1,
                'rental_date' => $tomorrow,
                'due_at' => $now->copy()->addDay()->setTime(20, 0),
                'status' => 'PENDING',
                'notes' => 'Evening practice.',
            ]);
        }
    }
}
