<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\User\StoreUserRequest;
use App\Http\Requests\User\UpdateUserPhotoRequest;
use App\Http\Requests\User\UpdateUserRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use App\Services\ExportService;
use App\Services\UserService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Symfony\Component\HttpFoundation\Response;

/** CRUD de usuarios. */
class UserController extends Controller
{
    public function __construct(private readonly UserService $users) {}

    /** Lista los usuarios con sus perfiles, del más reciente al más antiguo. */
    public function index(): AnonymousResourceCollection
    {
        return UserResource::collection(User::withProfiles(User::orderByDesc('created_at')->get()));
    }

    /** Crea un usuario y le envía su contraseña por correo. */
    public function store(StoreUserRequest $request): JsonResponse
    {
        $user = $this->users->create(
            $request->safe()->except('photo'),
            $request->file('photo'),
        );

        return (new UserResource($user))->response()->setStatusCode(201);
    }

    /** Detalle del usuario con sus perfiles relacionados. */
    public function show(User $user): UserResource
    {
        return new UserResource($user);
    }

    /** Actualiza solo los campos enviados (JSON). La foto va en POST /users/{id}/photo. */
    public function update(UpdateUserRequest $request, User $user): UserResource|JsonResponse
    {
        // Evita que alguien se asigne más permisos o se quite los suyos
        if ($request->user()->is($user) && $request->has('profile_ids')
            && ! $user->hasSameProfiles($request->validated('profile_ids'))) {
            return response()->json([
                'message' => 'No puedes cambiar tus propios perfiles.',
            ], 403);
        }

        return new UserResource($this->users->update($user, $request->validated()));
    }

    /** Cambia la foto de perfil (form-data). */
    public function updatePhoto(UpdateUserPhotoRequest $request, User $user): UserResource
    {
        return new UserResource($this->users->updatePhoto($user, $request->file('photo')));
    }

    /** Elimina un usuario; nadie puede eliminarse a sí mismo. */
    public function destroy(Request $request, User $user): JsonResponse
    {
        if ($request->user()->is($user)) {
            return response()->json([
                'message' => 'No puedes eliminar tu propio usuario.',
            ], 403);
        }

        $this->users->delete($user);

        return response()->json(['message' => 'Usuario eliminado.']);
    }

    /** Descarga el listado de usuarios en PDF o Excel. */
    public function export(string $format, ExportService $exports): Response
    {
        return $exports->download($format, 'Usuarios', [
            'Código' => fn (User $u) => $u->code,
            'Usuario' => fn (User $u) => $u->email,
            'Nombre' => fn (User $u) => $u->name,
            'Fecha de creación' => fn (User $u) => $u->created_at?->format('d/m/Y H:i'),
        ], User::orderByDesc('created_at')->get());
    }
}
