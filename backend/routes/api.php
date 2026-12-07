<?php

use App\Http\Controllers\Api\AccountController;
use App\Http\Controllers\Api\AuditLogController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\ProductController;
use App\Http\Controllers\Api\ProfileController;
use App\Http\Controllers\Api\SectionController;
use App\Http\Controllers\Api\UserController;
use App\Services\ExportService;
use Illuminate\Support\Facades\Route;

Route::post('/auth/login', [AuthController::class, 'login'])->middleware('throttle:5,1');
Route::post('/auth/forgot-password', [AuthController::class, 'forgotPassword'])->middleware('throttle:3,1');

Route::middleware('auth:sanctum')->group(function () {
    // autentificacion
    Route::get('/auth/me', [AuthController::class, 'me']);
    Route::post('/auth/logout', [AuthController::class, 'logout']);

    // mi cuenta (sin middleware de sección: cada quien solo edita sus datos)
    Route::put('/auth/me', [AccountController::class, 'update']);
    Route::post('/auth/me/photo', [AccountController::class, 'updatePhoto']);
    Route::put('/auth/me/password', [AccountController::class, 'updatePassword'])->middleware('throttle:5,1');

    // bitacora
    Route::get('/audit-logs', [AuditLogController::class, 'index'])->middleware('section:bitacora');

    // productos
    Route::middleware('section:productos')->group(function () {
        Route::get('/products/export/{format}', [ProductController::class, 'export'])
            ->whereIn('format', ExportService::FORMATS);
        Route::apiResource('products', ProductController::class);
    });

    Route::middleware('section:usuarios')->group(function () {
        Route::get('/users/export/{format}', [UserController::class, 'export'])->whereIn('format', ExportService::FORMATS);
        Route::post('/users/{user}/photo', [UserController::class, 'updatePhoto']);
        Route::apiResource('users', UserController::class);
    });

    Route::middleware('section:perfiles')->group(function () {
        Route::get('/profiles/export/{format}', [ProfileController::class, 'export'])
            ->whereIn('format', ExportService::FORMATS);
        Route::apiResource('profiles', ProfileController::class);
        Route::get('/sections', [SectionController::class, 'index']);
    });
});
