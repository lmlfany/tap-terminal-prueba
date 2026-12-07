<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Profile\ProfileRequest;
use App\Http\Requests\Profile\UpdateProfileRequest;
use App\Http\Resources\ProfileResource;
use App\Models\Profile;
use App\Models\User;
use App\Services\ExportService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Symfony\Component\HttpFoundation\Response;

/** CRUD de perfiles y sus secciones*/
class ProfileController extends Controller
{
    /** Lista los perfiles. */
    public function index(): AnonymousResourceCollection
    {
        return ProfileResource::collection(Profile::orderByDesc('created_at')->get());
    }

    /** Crea un perfil con sus secciones. */
    public function store(ProfileRequest $request): JsonResponse
    {
        $profile = Profile::create($request->validated());

        return (new ProfileResource($profile))->response()->setStatusCode(201);
    }

    /** Detalle del perfil (para el modal). */
    public function show(Profile $profile): ProfileResource
    {
        return new ProfileResource($profile);
    }

    /** Actualiza nombre y secciones. */
    public function update(UpdateProfileRequest $request, Profile $profile): ProfileResource|JsonResponse
    {
        // Las secciones de un perfil propio no se tocan: ni escalar permisos ni quedarse sin acceso
        if ($request->has('sections')
            && $request->user()->hasProfile($profile->id)
            && ! $profile->hasSameSections($request->validated('sections'))) {
            return response()->json([
                'message' => 'No puedes cambiar las secciones de un perfil que tienes asignado.',
            ], 403);
        }

        $profile->update($request->validated());

        return new ProfileResource($profile);
    }

    /** Elimina el perfil solo si ningún usuario lo tiene asignado. */
    public function destroy(Profile $profile): JsonResponse
    {
        if (User::where('profile_ids', $profile->id)->exists()) {
            return response()->json([
                'message' => 'No se puede eliminar: hay usuarios con este perfil.',
            ], 409);
        }

        $profile->delete();

        return response()->json(['message' => 'Perfil eliminado.']);
    }

    /** Descarga el listado de perfiles en PDF o Excel. */
    public function export(string $format, ExportService $exports): Response
    {
        return $exports->download($format, 'Perfiles', [
            'Código' => fn (Profile $p) => $p->code,
            'Nombre' => fn (Profile $p) => $p->name,
            'Fecha de creación' => fn (Profile $p) => $p->created_at?->format('d/m/Y H:i'),
        ], Profile::orderByDesc('created_at')->get());
    }
}
