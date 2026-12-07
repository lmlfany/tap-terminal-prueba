<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\ForgotPasswordRequest;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use App\Services\UserService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

/** Flujo de auth */
class AuthController extends Controller
{
    /** Inicia sesión y devuelve un token Bearer. */
    public function login(LoginRequest $request): JsonResponse
    {
        $user = User::where('email', $request->email)->first();

        if (! $user || ! Hash::check($request->password, $user->password)) {
            return response()->json(['message' => 'Credenciales incorrectas.'], 401);
        }

        return response()->json([
            'token' => $user->createToken('api')->plainTextToken,
            'user' => new UserResource($user),
            'sections' => $user->sectionKeys(),
        ]);
    }

    /** Devuelve el usuario autenticado y sus secciones. */
    public function me(Request $request): JsonResponse
    {
        return response()->json([
            'user' => new UserResource($request->user()),
            'sections' => $request->user()->sectionKeys(),
        ]);
    }

    /** Revoca el token actual. */
    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json(['message' => 'Sesión cerrada.']);
    }

    /** Recuperación de contraseña: envía una contraseña temporal al correo registrado (503 si falla el envío). */
    public function forgotPassword(ForgotPasswordRequest $request, UserService $users): JsonResponse
    {
        if (! $users->recoverPassword($request->validated('email'))) {
            return response()->json([
                'message' => 'No se pudo enviar el correo. Tu contraseña no cambió; intenta de nuevo más tarde.',
            ], 503);
        }

        return response()->json([
            'message' => 'Te enviamos una contraseña temporal a tu correo.',
        ]);
    }
}
