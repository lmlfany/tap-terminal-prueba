<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Account\ChangePasswordRequest;
use App\Http\Requests\Account\UpdateAccountRequest;
use App\Http\Requests\User\UpdateUserPhotoRequest;
use App\Http\Resources\UserResource;
use App\Services\UserService;
use Illuminate\Http\JsonResponse;

/**
 * "Mi cuenta": el usuario autenticado edita sus propios datos.
 * Siempre actúa sobre $request->user(); no recibe id ni perfiles.
 */
class AccountController extends Controller
{
    public function __construct(private readonly UserService $users) {}

    /** Actualiza nombre y/o teléfono. */
    public function update(UpdateAccountRequest $request): UserResource
    {
        return new UserResource($this->users->update($request->user(), $request->validated()));
    }

    /** Cambia la foto de perfil (form-data). */
    public function updatePhoto(UpdateUserPhotoRequest $request): UserResource
    {
        return new UserResource($this->users->updatePhoto($request->user(), $request->file('photo')));
    }

    /** Cambia la contraseña y cierra las demás sesiones abiertas. */
    public function updatePassword(ChangePasswordRequest $request): JsonResponse
    {
        $user = $request->user();

        $this->users->changePassword($user, $request->validated('password'), $user->currentAccessToken()->getKey());

        return response()->json(['message' => 'Contraseña actualizada.']);
    }
}
