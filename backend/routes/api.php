<?php

use App\Http\Controllers\Api\AdminController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\FaqRequestController;
use App\Http\Controllers\Api\QrScannerController;
use App\Http\Controllers\Api\RoomChangeController;
use App\Http\Controllers\Api\RoomController;
use App\Http\Controllers\Api\SearchController;
use App\Http\Controllers\Api\ServiceRequestController;
use App\Http\Controllers\Api\SportsController;
use App\Http\Controllers\Api\StudentController;
use Illuminate\Support\Facades\Route;

Route::get('/health', fn () => response()->json(['status' => 'ok', 'timestamp' => now()->toIso8601String()]));

Route::post('/auth/login', [AuthController::class, 'login']);
Route::get('/auth/demo-accounts', [AuthController::class, 'demoAccounts']);

// Public or authenticated FAQ Requests
Route::get('/faq-requests', [FaqRequestController::class, 'index']);
Route::post('/faq-requests', [FaqRequestController::class, 'store']);

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/auth/logout', [AuthController::class, 'logout']);
    Route::get('/auth/me', [AuthController::class, 'me']);

    Route::get('/search', [SearchController::class, 'search']);

    // Shared authenticated read views (strictly scoped per role inside controllers)
    Route::get('/rooms', [RoomController::class, 'index']);
    Route::get('/courts', [SportsController::class, 'courts']);
    Route::get('/equipment', [SportsController::class, 'equipment']);

    // Student portal
    Route::middleware('role:student')->group(function () {
        Route::get('/student/overview', [StudentController::class, 'overview']);
        Route::post('/room-change-requests', [RoomChangeController::class, 'store']);
        Route::post('/room-change-requests/{roomChangeRequest}/cancel', [RoomChangeController::class, 'cancel']);
        Route::post('/service-requests', [ServiceRequestController::class, 'store']);
        Route::post('/service-requests/{serviceRequest}/cancel', [ServiceRequestController::class, 'cancel']);
        Route::post('/bookings/{courtBooking}/cancel', [SportsController::class, 'cancelBooking']);
        Route::post('/rentals', [SportsController::class, 'storeRental']);
        Route::post('/rentals/{equipmentRental}/cancel', [SportsController::class, 'cancelRental']);
    });

    // Shared booking & request reads
    Route::middleware('role:student,admin,hostel_manager')->group(function () {
        Route::get('/room-change-requests', [RoomChangeController::class, 'index']);
        Route::get('/service-requests', [ServiceRequestController::class, 'index']);
    });

    Route::middleware('role:student,admin,sports_staff')->group(function () {
        Route::get('/bookings', [SportsController::class, 'bookings']);
        Route::post('/bookings', [SportsController::class, 'storeBooking']);
        Route::get('/rentals', [SportsController::class, 'rentals']);
    });

    // Hostel Manager duty check-in/out
    Route::middleware('role:hostel_manager')->post('/manager/duty-toggle', [AdminController::class, 'toggleManagerDuty']);

    // Hostel Manager + Admin workflows
    Route::middleware('role:admin,hostel_manager')->group(function () {
        Route::post('/rooms', [RoomController::class, 'store']);
        Route::patch('/rooms/{room}', [RoomController::class, 'update']);
        Route::patch('/room-change-requests/{roomChangeRequest}/status', [RoomChangeController::class, 'updateStatus']);
        Route::patch('/service-requests/{serviceRequest}/status', [ServiceRequestController::class, 'updateStatus']);
        Route::post('/qr/scan', [QrScannerController::class, 'scan']);
        Route::get('/attendance-summary', [QrScannerController::class, 'summary']);
        Route::get('/attendance-events', [QrScannerController::class, 'attendanceLogs']);
    });

    // Sports Department + Admin workflows
    Route::middleware('role:admin,sports_staff')->group(function () {
        Route::post('/courts', [SportsController::class, 'storeCourt']);
        Route::patch('/courts/{court}', [SportsController::class, 'updateCourt']);
        Route::patch('/bookings/{courtBooking}/status', [SportsController::class, 'updateBookingStatus']);
        Route::post('/equipment', [SportsController::class, 'storeEquipment']);
        Route::patch('/equipment/{sportsEquipment}', [SportsController::class, 'updateEquipment']);
        Route::patch('/rentals/{equipmentRental}/status', [SportsController::class, 'updateRentalStatus']);
    });

    // Admin-only private operations
    Route::middleware('role:admin')->group(function () {
        Route::patch('/faq-requests/{faqRequest}', [FaqRequestController::class, 'update']);
        Route::prefix('admin')->group(function () {
            Route::get('/overview', [AdminController::class, 'overview']);
            Route::get('/roles', [AdminController::class, 'roles']);
            Route::get('/users', [AdminController::class, 'users']);
            Route::post('/users', [AdminController::class, 'storeUser']);
            Route::patch('/users/{user}', [AdminController::class, 'updateUser']);
        });
    });
});
