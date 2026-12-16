<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('roles', function (Blueprint $table) {
            $table->id();
            $table->string('slug', 40)->unique();
            $table->string('name', 80);
            $table->string('description', 255)->nullable();
            $table->timestamps();
        });

        Schema::create('rooms', function (Blueprint $table) {
            $table->id();
            $table->string('block', 60);
            $table->string('room_number', 30)->unique();
            $table->unsignedTinyInteger('floor')->default(1);
            $table->string('room_type', 20); // AC or NON_AC
            $table->unsignedTinyInteger('capacity')->default(2);
            $table->unsignedInteger('monthly_fee')->default(4500);
            $table->string('status', 25)->default('AVAILABLE'); // AVAILABLE, MAINTENANCE
            $table->json('amenities')->nullable();
            $table->timestamps();

            $table->index(['room_type', 'status']);
            $table->index('block');
        });

        Schema::table('users', function (Blueprint $table) {
            $table->foreignId('role_id')->nullable()->after('id')->constrained('roles')->nullOnDelete();
            $table->string('student_id', 40)->nullable()->unique()->after('email');
            $table->string('staff_id', 40)->nullable()->unique()->after('student_id');
            $table->string('phone', 30)->nullable()->after('staff_id');
            $table->string('department', 80)->nullable()->after('phone');
            $table->foreignId('room_id')->nullable()->after('department')->constrained('rooms')->nullOnDelete();
            $table->string('qr_attendance_secret', 80)->nullable()->unique()->after('room_id');
            $table->string('qr_gate_secret', 80)->nullable()->unique()->after('qr_attendance_secret');
            $table->boolean('is_active')->default(true)->after('qr_gate_secret');

            $table->index(['role_id', 'is_active']);
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropConstrainedForeignId('room_id');
            $table->dropConstrainedForeignId('role_id');
            $table->dropColumn([
                'student_id',
                'staff_id',
                'phone',
                'department',
                'qr_attendance_secret',
                'qr_gate_secret',
                'is_active',
            ]);
        });

        Schema::dropIfExists('rooms');
        Schema::dropIfExists('roles');
    }
};
