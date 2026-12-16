<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->date('on_duty_date')->nullable()->after('is_active');
            $table->timestamp('checked_in_at')->nullable()->after('on_duty_date');
        });

        Schema::create('faq_requests', function (Blueprint $table) {
            $table->id();
            $table->string('request_code', 32)->unique();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('requester_name', 120);
            $table->string('requester_email', 160);
            $table->string('portal_role', 40)->nullable();
            $table->string('category', 60);
            $table->text('question');
            $table->string('status', 25)->default('OPEN'); // OPEN, ANSWERED, PUBLISHED
            $table->text('admin_answer')->nullable();
            $table->foreignId('answered_by_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index('status');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('faq_requests');

        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['on_duty_date', 'checked_in_at']);
        });
    }
};
