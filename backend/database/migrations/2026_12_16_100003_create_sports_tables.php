<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('courts', function (Blueprint $table) {
            $table->id();
            $table->string('code', 32)->unique();
            $table->string('name', 120);
            $table->string('sport_type', 60);
            $table->string('location', 120);
            $table->string('open_time', 5)->default('06:00');
            $table->string('close_time', 5)->default('22:00');
            $table->unsignedSmallInteger('slot_duration_minutes')->default(60);
            $table->boolean('is_active')->default(true);
            $table->string('maintenance_note', 255)->nullable();
            $table->timestamps();

            $table->index(['sport_type', 'is_active']);
        });

        Schema::create('court_bookings', function (Blueprint $table) {
            $table->id();
            $table->string('booking_code', 32)->unique();
            $table->foreignId('court_id')->constrained('courts')->cascadeOnDelete();
            $table->foreignId('student_user_id')->constrained('users')->cascadeOnDelete();
            $table->string('student_id_snapshot', 40);
            $table->date('booking_date');
            $table->string('start_time', 5);
            $table->string('end_time', 5);
            $table->string('purpose', 180)->nullable();
            $table->string('status', 25)->default('PENDING'); // PENDING, APPROVED, REJECTED, CANCELLED, COMPLETED
            $table->foreignId('reviewed_by_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('review_notes', 255)->nullable();
            $table->timestamps();

            $table->index(['court_id', 'booking_date', 'status']);
            $table->index(['student_user_id', 'booking_date']);
        });

        Schema::create('sports_equipment', function (Blueprint $table) {
            $table->id();
            $table->string('code', 32)->unique();
            $table->string('name', 120);
            $table->string('sport_type', 60);
            $table->unsignedSmallInteger('total_quantity')->default(1);
            $table->unsignedSmallInteger('available_quantity')->default(1);
            $table->string('condition_status', 25)->default('GOOD'); // GOOD, FAIR, MAINTENANCE
            $table->timestamps();

            $table->index('sport_type');
        });

        Schema::create('equipment_rentals', function (Blueprint $table) {
            $table->id();
            $table->string('rental_code', 32)->unique();
            $table->foreignId('equipment_id')->constrained('sports_equipment')->cascadeOnDelete();
            $table->foreignId('student_user_id')->constrained('users')->cascadeOnDelete();
            $table->unsignedSmallInteger('quantity')->default(1);
            $table->date('rental_date');
            $table->timestamp('due_at');
            $table->timestamp('returned_at')->nullable();
            $table->string('status', 25)->default('PENDING'); // PENDING, APPROVED, ISSUED, RETURNED, REJECTED, CANCELLED
            $table->foreignId('reviewed_by_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('notes', 255)->nullable();
            $table->timestamps();

            $table->index(['student_user_id', 'status']);
            $table->index(['equipment_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('equipment_rentals');
        Schema::dropIfExists('sports_equipment');
        Schema::dropIfExists('court_bookings');
        Schema::dropIfExists('courts');
    }
};
