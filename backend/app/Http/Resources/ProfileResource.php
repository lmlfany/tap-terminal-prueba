<?php

namespace App\Http\Resources;

use App\Models\Section;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** Tabla de perfil con sus secciones */
class ProfileResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'code' => $this->code,
            'name' => $this->name,
            'sections' => Section::whereIn('key', $this->sections ?? [])
                ->get(['key', 'name'])
                ->map(fn ($s) => ['key' => $s->key, 'name' => $s->name]),
            'created_at' => $this->created_at?->format('d/m/Y H:i'),
        ];
    }
}
