<?php

use Illuminate\Http\Request;
use App\Http\Controllers\Api\AuthController;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\ProductController;
use App\Http\Controllers\Api\AuditLogController;
use App\Http\Controllers\Api\ProfileController;
use App\Http\Controllers\Api\SectionController;

Route::post('/auth/login', [AuthController::class, 'login'])->middleware('throttle:5,1');

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/auth/me', [AuthController::class, 'me']);
    Route::post('/auth/logout', [AuthController::class, 'logout']);
    Route::get('/audit-logs', [AuditLogController::class, 'index'])->middleware('section:bitacora');
    Route::middleware('section:productos')->group(function () {
        Route::apiResource('products', ProductController::class);
    });

    Route::middleware('section:perfiles')->group(function () {
        Route::apiResource('profiles', ProfileController::class);
        Route::get('/sections', [SectionController::class, 'index']);
    });
});

