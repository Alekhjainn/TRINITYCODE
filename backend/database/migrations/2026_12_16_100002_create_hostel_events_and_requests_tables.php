<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('attendance_events', function (Blueprint $table) {
            $table->id();
            $table->string('event_code', 32)->unique();
            $table->foreignId('student_user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('recorded_by_user_id')->constrained('users')->cascadeOnDelete();
            $table->string('scanner_label', 100);
            $table->string('status', 20)->default('PRESENT'); // PRESENT, LATE
            $table->string('token_type', 20)->default('ATTENDANCE');
            $table->text('notes')->nullable();
            $table->timestamp('recorded_at');
            $table->timestamps();

            $table->index(['student_user_id', 'recorded_at']);
        });

        Schema::create('gate_events', function (Blueprint $table) {
            $table->id();
            $table->string('event_code', 32)->unique();
            $table->foreignId('student_user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('recorded_by_user_id')->constrained('users')->cascadeOnDelete();
            $table->string('scanner_label', 100);
            $table->string('direction', 20); // ENTRY, EXIT
            $table->string('token_type', 20)->default('GATE');
            $table->string('destination_or_note', 255)->nullable();
            $table->timestamp('recorded_at');
            $table->timestamps();

            $table->index(['student_user_id', 'recorded_at']);
            $table->index('direction');
        });

        Schema::create('room_change_requests', function (Blueprint $table) {
            $table->id();
            $table->string('request_code', 32)->unique();
            $table->foreignId('student_user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('current_room_id')->nullable()->constrained('rooms')->nullOnDelete();
            $table->foreignId('requested_room_id')->nullable()->constrained('rooms')->nullOnDelete();
            $table->string('preferred_room_type', 20); // AC, NON_AC
            $table->text('reason');
            $table->string('status', 25)->default('PENDING'); // PENDING, UNDER_REVIEW, APPROVED, REJECTED, CANCELLED
            $table->foreignId('reviewed_by_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->text('review_notes')->nullable();
            $table->json('status_history')->nullable();
            $table->timestamps();

            $table->index(['student_user_id', 'status']);
            $table->index('status');
        });

        Schema::create('service_requests', function (Blueprint $table) {
            $table->id();
            $table->string('request_code', 32)->unique();
            $table->foreignId('student_user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('room_id')->nullable()->constrained('rooms')->nullOnDelete();
            $table->string('category', 30); // CLEANING, ROOM_SERVICE, FOOD_DELIVERY
            $table->string('title', 140);
            $table->text('details');
            $table->string('preferred_slot', 80)->nullable();
            $table->string('priority', 20)->default('NORMAL'); // NORMAL, URGENT
            $table->string('status', 25)->default('OPEN'); // OPEN, ASSIGNED, IN_PROGRESS, COMPLETED, CANCELLED
            $table->foreignId('assigned_to_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->text('staff_notes')->nullable();
            $table->json('status_history')->nullable();
            $table->timestamps();

            $table->index(['student_user_id', 'status']);
            $table->index(['category', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('service_requests');
        Schema::dropIfExists('room_change_requests');
        Schema::dropIfExists('gate_events');
        Schema::dropIfExists('attendance_events');
    }
};
