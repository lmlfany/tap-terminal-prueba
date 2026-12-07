<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

/** Tabla de Usuarios */
class UserResource extends JsonResource
{
    /** Los perfiles solo van en el detalle, no en el listado. */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'code' => $this->code,
            'email' => $this->email,
            'name' => $this->name,
            'phone' => $this->phone,
            'photo_url' => $this->photo ? Storage::disk('public')->url($this->photo) : null,
            'profiles' => $this->when(
                ! $request->routeIs('users.index'),
                fn () => $this->profiles()
                    ->map(fn ($p) => ['id' => $p->id, 'code' => $p->code, 'name' => $p->name])
                    ->values()
            ),
            'created_at' => $this->created_at?->format('d/m/Y H:i'),
        ];
    }
}
