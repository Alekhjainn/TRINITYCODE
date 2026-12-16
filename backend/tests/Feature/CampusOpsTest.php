<?php

namespace Tests\Feature;

use App\Models\Court;
use App\Models\EquipmentRental;
use App\Models\Room;
use App\Models\RoomChangeRequest;
use App\Models\SportsEquipment;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CampusOpsTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    public function test_five_towers_seeded_with_500_rooms_and_capacity_3_each(): void
    {
        $this->assertEquals(2500, Room::count());
        foreach (['T1', 'T2', 'T3', 'T4', 'T5'] as $tower) {
            $this->assertEquals(500, Room::where('block', $tower)->count());
            $this->assertEquals(1500, Room::where('block', $tower)->sum('capacity'));
        }

        $admin = User::where('email', 'admin@campusgrid.demo')->firstOrFail();
        Sanctum::actingAs($admin);

        $roomsRes = $this->getJson('/api/rooms?only_vacant=true&per_page=10')->assertStatus(200);
        $this->assertEquals(340, collect($roomsRes->json('towers'))->firstWhere('tower', 'T1')['occupied']);
        $this->assertEquals(275, collect($roomsRes->json('towers'))->firstWhere('tower', 'T2')['occupied']);
        $this->assertEquals(210, collect($roomsRes->json('towers'))->firstWhere('tower', 'T3')['occupied']);
        $this->assertEquals(165, collect($roomsRes->json('towers'))->firstWhere('tower', 'T4')['occupied']);
        $this->assertEquals(110, collect($roomsRes->json('towers'))->firstWhere('tower', 'T5')['occupied']);
        $this->assertEquals(1145, collect($roomsRes->json('towers'))->firstWhere('tower', 'T1')['vacant']);
        $this->assertEquals(1375, collect($roomsRes->json('towers'))->firstWhere('tower', 'T5')['vacant']);
    }

    public function test_role_based_access_control_enforced_on_backend(): void
    {
        $student = User::where('email', 'student@campusgrid.demo')->firstOrFail();
        $sports = User::where('email', 'sports@campusgrid.demo')->firstOrFail();

        $this->getJson('/api/admin/overview')->assertStatus(401);

        Sanctum::actingAs($student);
        $this->getJson('/api/admin/overview')->assertStatus(403);
        $this->postJson('/api/qr/scan', [])->assertStatus(403);

        Sanctum::actingAs($sports);
        $this->getJson('/api/admin/overview')->assertStatus(403);
        $this->getJson('/api/service-requests')->assertStatus(403);
        $this->getJson('/api/courts')->assertStatus(200);
    }

    public function test_attendance_qr_verification_and_summary_counts(): void
    {
        $absentStudent = User::where('student_id', 'STU-2026-103')->firstOrFail();
        $manager = User::where('email', 'manager@campusgrid.demo')->firstOrFail();

        Sanctum::actingAs($manager);

        // Reject invalid non-attendance token
        $this->postJson('/api/qr/scan', [
            'qr_payload' => 'GATE|STU-2026-103|invalid',
        ])->assertStatus(422);

        // Mark absent student present via Attendance QR only
        $this->postJson('/api/qr/scan', [
            'qr_payload' => $absentStudent->attendanceQrPayload(),
        ])->assertStatus(201)
            ->assertJsonFragment([
                'success' => true,
                'event_type' => 'ATTENDANCE',
            ]);

        $summary = $this->getJson('/api/attendance-summary')->assertStatus(200);
        $this->assertEquals(1100, $summary->json('counts.total_students'));
        $this->assertEquals(841, $summary->json('counts.present_today'));
        $this->assertEquals(259, $summary->json('counts.absent_today'));
    }

    public function test_food_delivery_is_removed_from_service_requests(): void
    {
        $student = User::where('email', 'student@campusgrid.demo')->firstOrFail();
        Sanctum::actingAs($student);

        $this->postJson('/api/service-requests', [
            'category' => 'FOOD_DELIVERY',
            'title' => 'Meal tray',
            'details' => 'Deliver to room',
        ])->assertStatus(422);

        $this->postJson('/api/service-requests', [
            'category' => 'CLEANING',
            'title' => 'Room sweep',
            'details' => 'Clean floor and windows',
        ])->assertStatus(201);
    }

    public function test_court_booking_prevents_time_slot_conflicts(): void
    {
        $student = User::where('email', 'student@campusgrid.demo')->firstOrFail();
        $court = Court::where('code', 'CRT-BDM-02')->firstOrFail();
        $date = now()->addDays(2)->toDateString();

        Sanctum::actingAs($student);

        $this->postJson('/api/bookings', [
            'court_id' => $court->id,
            'booking_date' => $date,
            'start_time' => '16:00',
            'end_time' => '17:00',
            'purpose' => 'Singles training',
        ])->assertStatus(201);

        $this->postJson('/api/bookings', [
            'court_id' => $court->id,
            'booking_date' => $date,
            'start_time' => '16:30',
            'end_time' => '17:30',
            'purpose' => 'Overlap attempt',
        ])->assertStatus(409);
    }

    public function test_room_change_approval_reassigns_student_room_and_records_history(): void
    {
        $manager = User::where('email', 'manager@campusgrid.demo')->firstOrFail();
        $rcr = RoomChangeRequest::where('status', 'UNDER_REVIEW')->firstOrFail();
        $targetAcRoom = Room::where('room_number', 'T2-100')->firstOrFail();

        Sanctum::actingAs($manager);

        $this->patchJson("/api/room-change-requests/{$rcr->id}/status", [
            'status' => 'APPROVED',
            'target_room_id' => $targetAcRoom->id,
            'review_notes' => 'Approved shift to T2-100.',
        ])->assertStatus(200);

        $this->assertEquals($targetAcRoom->id, $rcr->student->fresh()->room_id);
        $this->assertCount(3, $rcr->fresh()->status_history);
    }

    public function test_equipment_rental_updates_inventory_on_issue_and_return(): void
    {
        $sports = User::where('email', 'sports@campusgrid.demo')->firstOrFail();
        $pendingRental = EquipmentRental::where('status', 'PENDING')->firstOrFail();
        $initialAvail = $pendingRental->equipment->available_quantity;

        Sanctum::actingAs($sports);

        $this->patchJson("/api/rentals/{$pendingRental->id}/status", ['status' => 'ISSUED'])->assertStatus(200);
        $this->assertEquals(
            $initialAvail - $pendingRental->quantity,
            SportsEquipment::findOrFail($pendingRental->equipment_id)->available_quantity
        );

        $this->patchJson("/api/rentals/{$pendingRental->id}/status", ['status' => 'RETURNED'])->assertStatus(200);
        $this->assertEquals(
            $initialAvail,
            SportsEquipment::findOrFail($pendingRental->equipment_id)->available_quantity
        );
    }

    public function test_admin_overview_and_faq_requests_accuracy(): void
    {
        $admin = User::where('email', 'admin@campusgrid.demo')->firstOrFail();
        $student = User::where('email', 'student@campusgrid.demo')->firstOrFail();

        Sanctum::actingAs($student);
        $this->postJson('/api/faq-requests', [
            'category' => 'Hostel Towers',
            'question' => 'How are tower cleaning schedules assigned?',
        ])->assertStatus(201);

        Sanctum::actingAs($admin);
        $overview = $this->getJson('/api/admin/overview')->assertStatus(200);
        $this->assertEquals(2, $overview->json('hostel_managers.present_today'));
        $this->assertEquals(3, $overview->json('hostel_managers.total'));
        $this->assertEquals(2, $overview->json('room_changes.total'));
        $this->assertEquals(3, $overview->json('faq_requests.total'));
        $this->assertCount(5, $overview->json('tower_attendance'));
    }

    public function test_demo_accounts_endpoint_exposes_non_production_credentials(): void
    {
        config(['app.demo_seed_password' => 'CampusDemo#2026']);

        $this->getJson('/api/auth/demo-accounts')
            ->assertStatus(200)
            ->assertJsonFragment([
                'enabled' => true,
                'email' => 'student@campusgrid.demo',
                'password' => 'CampusDemo#2026',
            ]);
    }
}
