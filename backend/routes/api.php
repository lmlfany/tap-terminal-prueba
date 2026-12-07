<?php

use App\Http\Controllers\Api\AuditLogController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\ProductController;
use App\Http\Controllers\Api\ProfileController;
use App\Http\Controllers\Api\SectionController;
use App\Http\Controllers\Api\UserController;
use Illuminate\Support\Facades\Route;

Route::post('/auth/login', [AuthController::class, 'login'])->middleware('throttle:5,1');
Route::post('/auth/forgot-password', [AuthController::class, 'forgotPassword'])->middleware('throttle:3,1');

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/auth/me', [AuthController::class, 'me']);
    Route::post('/auth/logout', [AuthController::class, 'logout']);
    Route::get('/audit-logs', [AuditLogController::class, 'index'])->middleware('section:bitacora');
    Route::middleware('section:productos')->group(function () {
        Route::get('/products/export/{format}', [ProductController::class, 'export'])
        ->whereIn('format', ['pdf', 'excel']);
        Route::apiResource('products', ProductController::class);
    });

    Route::middleware('section:usuarios')->group(function () {
        Route::apiResource('users', UserController::class);
    });

    Route::middleware('section:perfiles')->group(function () {
        Route::apiResource('profiles', ProfileController::class);
        Route::get('/sections', [SectionController::class, 'index']);
    });
});
